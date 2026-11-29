const Device = require("../models/Device");
const Reading = require("../models/Reading");
const User = require("../models/User");
const { calculateTariff } = require("../utils/tariff");

const getDashboard = async (req, res) => {
  try {
    const userId = req.user.userId;

    const user = await User.findById(userId).select("ratePerKWh").lean();
    const userRate =
      user && Number.isFinite(user.ratePerKWh) && user.ratePerKWh >= 0
        ? user.ratePerKWh
        : undefined;

    // Get only this user's devices
    const devices = await Device.find({
      owner: userId,
    }).lean();

    if (devices.length === 0) {
      const tariff = calculateTariff(0, userRate);
      return res.status(200).json({
        totalEnergyKWh: 0,
        totalUnits: 0,
        currentPowerKW: 0,
        activeDevices: 0,
        totalDevices: 0,
        offlineDevices: 0,
        estimatedCost: 0,
        projectedMonthlyCost: 0,
        ratePerKWh: tariff.ratePerKWh,
        ratePerUnit: tariff.ratePerUnit,
        currency: tariff.currency,
        currencyCode: tariff.currencyCode,
        peakPowerKW: 0,
        devices: [],
      });
    }

    const deviceIds = devices.map(
      (device) => device.deviceId
    );

    // Start of today in IST (UTC+5:30)
    const now = new Date();

    const istNow = new Date(
      now.getTime() + 5.5 * 60 * 60 * 1000
    );

    istNow.setUTCHours(0, 0, 0, 0);

    const startOfDay = new Date(
      istNow.getTime() -
        5.5 * 60 * 60 * 1000
    );

    // Get today's readings for user's devices
    const readings = await Reading.find({
      deviceId: {
        $in: deviceIds,
      },
      timestamp: {
        $gte: startOfDay,
      },
    })
      .sort({ timestamp: 1 })
      .lean();

    // Group readings by device
    const readingsByDevice = {};

    for (const reading of readings) {
      if (!readingsByDevice[reading.deviceId]) {
        readingsByDevice[reading.deviceId] = [];
      }

      readingsByDevice[reading.deviceId].push(
        reading
      );
    }

    let totalEnergyKWh = 0;
    let peakPowerW = 0;
    let currentPowerW = 0;

    const twoMinutesAgo = new Date(now.getTime() - 2 * 60 * 1000);

    const deviceSummaries = [];

    for (const device of devices) {
      const deviceReadings =
        readingsByDevice[device.deviceId] || [];

      // Calculate peak power
      for (const reading of deviceReadings) {
        const power = Number(reading.power) || 0;

        if (power > peakPowerW) {
          peakPowerW = power;
        }
      }

      // Latest reading for this device
      let latestReading =
        deviceReadings.length > 0
          ? deviceReadings[
              deviceReadings.length - 1
            ]
          : null;

      if (!latestReading) {
        latestReading = await Reading.findOne({ deviceId: device.deviceId })
          .sort({ timestamp: -1 })
          .lean();
      }

      const isHardwareActive = !!(
        device.powerState === "ON" &&
        device.lastSeen &&
        new Date(device.lastSeen) >= twoMinutesAgo &&
        latestReading &&
        latestReading.timestamp &&
        new Date(latestReading.timestamp) >= twoMinutesAgo &&
        (!device.turnedOnAt || new Date(latestReading.timestamp) >= new Date(device.turnedOnAt))
      );

      const deviceRealTimePowerW = isHardwareActive ? Number(latestReading.power) || 0 : 0;
      currentPowerW += deviceRealTimePowerW;

      // Energy calculation
      let deviceEnergyKWh = 0;

      for (
        let i = 1;
        i < deviceReadings.length;
        i++
      ) {
        const previous =
          deviceReadings[i - 1];

        const current =
          deviceReadings[i];

        const previousTime =
          new Date(
            previous.timestamp
          ).getTime();

        const currentTime =
          new Date(
            current.timestamp
          ).getTime();

        const hours =
          (currentTime - previousTime) /
          (1000 * 60 * 60);

        if (hours <= 0) {
          continue;
        }

        const averagePowerW =
          (Number(previous.power) +
            Number(current.power)) /
          2;

        deviceEnergyKWh +=
          (averagePowerW * hours) / 1000;
      }

      const activeEnergyKWh = Math.max(Number(device.dailyEnergyKWh || 0), deviceEnergyKWh);
      totalEnergyKWh += activeEnergyKWh;

      const isOnline = !!(device.lastSeen && new Date(device.lastSeen) >= twoMinutesAgo);

      deviceSummaries.push({
        deviceId: device.deviceId,
        name: device.name,
        location: device.location || "",
        status: isOnline ? "online" : "offline",
        isOnline,
        powerState: device.powerState || "OFF",
        powerLimit: device.powerLimit !== undefined && device.powerLimit !== null ? device.powerLimit : null,
        currentPowerW: deviceRealTimePowerW,
        energyKWh: Number(
          activeEnergyKWh.toFixed(4)
        ),
        dailyEnergyKWh: Number(
          activeEnergyKWh.toFixed(4)
        ),
        ratePerKWh: userRate || 8,
        voltage: isHardwareActive && latestReading ? Number(latestReading.voltage || 0) : 0,
        current: isHardwareActive && latestReading ? Number(latestReading.current || 0) : 0,
        frequency: isHardwareActive && latestReading && latestReading.frequency !== null && latestReading.frequency !== undefined ? Number(latestReading.frequency) : 0,
        powerFactor: isHardwareActive && latestReading && latestReading.powerFactor !== null && latestReading.powerFactor !== undefined ? Number(latestReading.powerFactor) : 0,
        lastSeen: device.lastSeen,
        rawReading: latestReading,
      });
    }

    // Active = user has powered the device ON via the app
    const activeDevices = devices.filter(
      (device) => device.powerState === "ON"
    ).length;

    // Hardware online = device sent a reading within the last 2 minutes
    const hardwareOnline = devices.filter(
      (device) => device.lastSeen && new Date(device.lastSeen) >= twoMinutesAgo
    ).length;

    const offlineDevices = devices.length - activeDevices;

    const tariff = calculateTariff(totalEnergyKWh, userRate);

    // Find the latest reading across all devices for live telemetry cards
    let latestSystemReading = null;
    for (const dev of deviceSummaries) {
      if (dev.rawReading) {
        if (!latestSystemReading || new Date(dev.rawReading.timestamp) > new Date(latestSystemReading.timestamp)) {
          latestSystemReading = dev.rawReading;
        }
      }
    }

    // Clean up internal rawReading property before sending
    deviceSummaries.forEach(d => { delete d.rawReading; });

    return res.status(200).json({
      totalEnergyKWh: Number(
        totalEnergyKWh.toFixed(4)
      ),
      totalUnits: Number(totalEnergyKWh.toFixed(4)),

      currentPowerKW: Number(
        (currentPowerW / 1000).toFixed(3)
      ),

      currentPowerW: Number(currentPowerW.toFixed(1)),

      activeDevices,

      hardwareOnline,

      totalDevices: devices.length,

      offlineDevices,

      estimatedCost: tariff.dailyCost,

      projectedMonthlyCost: tariff.projectedMonthlyCost,

      ratePerKWh: tariff.ratePerKWh,
      ratePerUnit: tariff.ratePerUnit,
      currency: tariff.currency,
      currencyCode: tariff.currencyCode,

      peakPowerKW: Number(
        (peakPowerW / 1000).toFixed(3)
      ),

      latestVoltage: latestSystemReading ? Number(latestSystemReading.voltage || 0) : 0,
      latestFrequency: latestSystemReading && latestSystemReading.frequency !== null && latestSystemReading.frequency !== undefined ? Number(latestSystemReading.frequency) : 0,
      latestCurrent: latestSystemReading ? Number(latestSystemReading.current || 0) : 0,
      latestPowerFactor: latestSystemReading && latestSystemReading.powerFactor !== null && latestSystemReading.powerFactor !== undefined ? Number(latestSystemReading.powerFactor) : 0,

      devices: deviceSummaries,
    });
  } catch (error) {
    console.error(
      "Dashboard data error:",
      error
    );

    return res.status(500).json({
      message:
        "Unable to load dashboard data.",
    });
  }
};

module.exports = {
  getDashboard,
};