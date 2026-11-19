const Device = require("../models/Device");
const Reading = require("../models/Reading");

const getEnergyChart = async (req, res) => {
  try {
    const userId = req.user.userId;
    const period = req.query.period || "week";
    const offset = Math.max(0, parseInt(req.query.offset, 10) || 0);

    const devices = await Device.find({
      owner: userId,
    }).lean();

    const deviceIds = devices.map((device) => device.deviceId);

    const now = new Date();
    // Indian Standard Time (IST, UTC+5:30) offset in ms
    const istOffsetMs = 5.5 * 60 * 60 * 1000;
    const nowIST = new Date(now.getTime() + istOffsetMs);

    let startDate, endDate, dateRangeLabel;
    const bucketLabels = [];

    if (period === "today") {
      const targetIST = new Date(nowIST);
      targetIST.setUTCDate(targetIST.getUTCDate() - offset);
      targetIST.setUTCHours(0, 0, 0, 0);

      startDate = new Date(targetIST.getTime() - istOffsetMs);
      const targetEndIST = new Date(targetIST);
      targetEndIST.setUTCHours(23, 59, 59, 999);
      endDate = new Date(targetEndIST.getTime() - istOffsetMs);

      // Hourly 3-hour interval slots for the day
      for (let h = 0; h < 24; h += 3) {
        const slotDate = new Date(targetIST);
        slotDate.setUTCHours(h, 0, 0, 0);
        const label = slotDate.toLocaleTimeString("en-IN", { timeZone: "UTC", hour: "numeric", hour12: true });
        bucketLabels.push(label);
      }

      const dayName = offset === 0 ? "Today" : offset === 1 ? "Yesterday" : targetIST.toLocaleDateString("en-IN", { timeZone: "UTC", weekday: "short" });
      const formattedDate = targetIST.toLocaleDateString("en-IN", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
      dateRangeLabel = `${dayName} (${formattedDate})`;

    } else if (period === "week") {
      const endIST = new Date(nowIST);
      endIST.setUTCDate(endIST.getUTCDate() - (offset * 7));
      endIST.setUTCHours(23, 59, 59, 999);
      endDate = new Date(endIST.getTime() - istOffsetMs);

      const startIST = new Date(endIST);
      startIST.setUTCDate(startIST.getUTCDate() - 6);
      startIST.setUTCHours(0, 0, 0, 0);
      startDate = new Date(startIST.getTime() - istOffsetMs);

      // Pre-populate chronological 7-day buckets
      for (let d = 0; d < 7; d++) {
        const dayIST = new Date(startIST);
        dayIST.setUTCDate(dayIST.getUTCDate() + d);
        const label = dayIST.toLocaleDateString("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
        bucketLabels.push(label);
      }

      const startStr = startIST.toLocaleDateString("en-IN", { timeZone: "UTC", day: "numeric", month: "short" });
      const endStr = endIST.toLocaleDateString("en-IN", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
      dateRangeLabel = offset === 0 
        ? `Current 7 Days (${startStr} – ${endStr})` 
        : offset === 1 
        ? `Previous Week (${startStr} – ${endStr})` 
        : `${offset} Weeks Ago (${startStr} – ${endStr})`;

    } else if (period === "month") {
      const endIST = new Date(nowIST);
      endIST.setUTCDate(endIST.getUTCDate() - (offset * 30));
      endIST.setUTCHours(23, 59, 59, 999);
      endDate = new Date(endIST.getTime() - istOffsetMs);

      const startIST = new Date(endIST);
      startIST.setUTCDate(startIST.getUTCDate() - 29);
      startIST.setUTCHours(0, 0, 0, 0);
      startDate = new Date(startIST.getTime() - istOffsetMs);

      // Pre-populate chronological 30-day buckets
      for (let d = 0; d < 30; d++) {
        const dayIST = new Date(startIST);
        dayIST.setUTCDate(dayIST.getUTCDate() + d);
        const label = dayIST.toLocaleDateString("en-IN", { timeZone: "UTC", day: "numeric", month: "short" });
        bucketLabels.push(label);
      }

      const startStr = startIST.toLocaleDateString("en-IN", { timeZone: "UTC", day: "numeric", month: "short" });
      const endStr = endIST.toLocaleDateString("en-IN", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
      dateRangeLabel = offset === 0 
        ? `Current Month (${startStr} – ${endStr})` 
        : offset === 1 
        ? `Previous Month (${startStr} – ${endStr})` 
        : `${offset} Months Ago (${startStr} – ${endStr})`;

    } else {
      return res.status(400).json({
        message: "Invalid period. Use 'today', 'week', or 'month'.",
      });
    }

    if (deviceIds.length === 0) {
      return res.status(200).json({
        period,
        offset,
        dateRangeLabel,
        totalEnergyKWh: 0,
        data: bucketLabels.map((label) => ({ label, energy: 0 })),
      });
    }

    const readings = await Reading.find({
      deviceId: {
        $in: deviceIds,
      },
      timestamp: {
        $gte: startDate,
        $lte: endDate,
      },
    })
      .sort({ timestamp: 1 })
      .lean();

    const buckets = {};
    for (const label of bucketLabels) {
      buckets[label] = 0;
    }

    const getLabel = (dateUTC) => {
      const dateIST = new Date(dateUTC.getTime() + istOffsetMs);
      if (period === "today") {
        const h = Math.floor(dateIST.getUTCHours() / 3) * 3;
        const slotDate = new Date(dateIST);
        slotDate.setUTCHours(h, 0, 0, 0);
        return slotDate.toLocaleTimeString("en-IN", { timeZone: "UTC", hour: "numeric", hour12: true });
      } else if (period === "week") {
        return dateIST.toLocaleDateString("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
      } else {
        return dateIST.toLocaleDateString("en-IN", { timeZone: "UTC", day: "numeric", month: "short" });
      }
    };

    let totalEnergyKWh = 0;

    const readingsByDevice = {};
    for (const r of readings) {
      if (!readingsByDevice[r.deviceId]) {
        readingsByDevice[r.deviceId] = [];
      }
      readingsByDevice[r.deviceId].push(r);
    }

    for (const devId in readingsByDevice) {
      const devReadings = readingsByDevice[devId];
      if (devReadings.length === 1) {
        const r = devReadings[0];
        const label = getLabel(new Date(r.timestamp));
        if (buckets[label] !== undefined) {
          const power = Number(r.power) || 0;
          const e = Number(r.energy) > 0 ? Number(r.energy) : (power * (5 / 3600)) / 1000;
          buckets[label] += e;
          totalEnergyKWh += e;
        }
        continue;
      }

      for (let i = 1; i < devReadings.length; i++) {
        const prev = devReadings[i - 1];
        const curr = devReadings[i];

        const prevTime = new Date(prev.timestamp).getTime();
        const currTime = new Date(curr.timestamp).getTime();
        const hours = (currTime - prevTime) / (1000 * 60 * 60);

        if (hours <= 0) continue;
        const cappedHours = Math.min(hours, 1);

        const avgPowerW = (Number(prev.power || 0) + Number(curr.power || 0)) / 2;
        const energyKWh = (avgPowerW * cappedHours) / 1000;

        totalEnergyKWh += energyKWh;

        const label = getLabel(new Date(curr.timestamp));
        if (buckets[label] !== undefined) {
          buckets[label] += energyKWh;
        }
      }
    }

    const data = bucketLabels.map((label) => ({
      label,
      energy: Number((buckets[label] || 0).toFixed(4)),
    }));

    return res.status(200).json({
      period,
      offset,
      dateRangeLabel,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      totalEnergyKWh: Number(totalEnergyKWh.toFixed(4)),
      data,
    });
  } catch (error) {
    console.error("Energy chart error:", error);
    return res.status(500).json({
      message: "Unable to load energy chart.",
    });
  }
};

module.exports = {
  getEnergyChart,
};
