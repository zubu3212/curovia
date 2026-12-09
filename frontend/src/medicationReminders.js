const dhakaClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const dailyTimes = ['08:00', '13:00', '21:00'];
const slotTimes = {
  MORNING_BEFORE_MEAL: dailyTimes[0],
  MORNING_AFTER_MEAL: dailyTimes[0],
  AFTERNOON: dailyTimes[1],
  NIGHT_BEFORE_MEAL: dailyTimes[2],
  NIGHT_AFTER_MEAL: dailyTimes[2],
  BEDTIME: dailyTimes[2],
};

export function automaticReminderTimes(medicine) {
  const frequency = (medicine.frequency ?? '')
    .replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6))
    .replace(/\s/g, '');
  if (/^[0-9]\+[0-9]\+[0-9]$/.test(frequency)) {
    const doses = frequency.split('+');
    return dailyTimes.filter((_, index) => Number(doses[index]) > 0);
  }
  const time = Object.hasOwn(slotTimes, medicine.timeSlot) ? slotTimes[medicine.timeSlot] : null;
  return time ? [time] : [];
}

export function dhakaDate(now = new Date()) {
  const { year, month, day } = Object.fromEntries(
    dhakaClock.formatToParts(now).map(({ type, value }) => [type, value])
  );
  return `${year}-${month}-${day}`;
}

export function medicationCourse(start, days) {
  const end = new Date(`${start}T00:00:00Z`);
  if (!Number.isSafeInteger(days) || days < 1 || !Number.isFinite(end.getTime())) return null;
  end.setUTCDate(end.getUTCDate() + days - 1);
  if (!Number.isFinite(end.getTime()) || end.getUTCFullYear() > 9999) return null;
  return { start, end: end.toISOString().slice(0, 10), days };
}

export function dueMedicationReminders(reminders, now) {
  const { year, month, day, hour, minute } = Object.fromEntries(
    dhakaClock.formatToParts(now).map(({ type, value }) => [type, value])
  );
  const time = `${hour}:${minute}`;
  const date = `${year}-${month}-${day}`;

  return Object.entries(reminders)
    .filter(([, reminder]) => reminder.times.includes(time) &&
      (!reminder.course || (reminder.course.start <= date && date <= reminder.course.end)))
    .map(([id, reminder]) => ({ id, name: reminder.name, time, key: `${date}/${id}/${time}` }));
}
