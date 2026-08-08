/* 123calendar.online — US holiday & observance engine (no dependencies) */
(function (root) {
  'use strict';

  function dow(y, m, d) { return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); }
  function daysInMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }

  // nth (1-based) weekday of a month, e.g. 3rd Monday of January
  function nthWeekday(y, m, weekday, n) {
    var first = dow(y, m, 1);
    var offset = (weekday - first + 7) % 7;
    return 1 + offset + (n - 1) * 7;
  }
  function lastWeekday(y, m, weekday) {
    var dim = daysInMonth(y, m);
    var last = dow(y, m, dim);
    return dim - ((last - weekday + 7) % 7);
  }
  // Anonymous Gregorian algorithm
  function easter(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100;
    var d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    var g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    var i = Math.floor(c / 4), k = c % 4;
    var l = (32 + 2 * e + 2 * i - h - k) % 7;
    var m = Math.floor((a + 11 * h + 22 * l) / 451);
    var month = Math.floor((h + l - 7 * m + 114) / 31);
    var day = ((h + l - 7 * m + 114) % 31) + 1;
    return { month: month, day: day };
  }
  function shift(y, m, d, delta) {
    var t = new Date(Date.UTC(y, m - 1, d + delta));
    return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate() };
  }

  // Returns array of {day, name, federal:bool, note}
  function holidaysFor(year, month) {
    var out = [];
    function add(day, name, federal, note) {
      if (day >= 1 && day <= daysInMonth(year, month)) {
        out.push({ day: day, name: name, federal: !!federal, note: note || '' });
      }
    }
    var e = easter(year);
    var goodFri = shift(year, e.month, e.day, -2);
    var palm = shift(year, e.month, e.day, -7);
    var ashWed = shift(year, e.month, e.day, -46);
    var thanksgiving = nthWeekday(year, 11, 4, 4);

    switch (month) {
      case 1:
        add(1, "New Year's Day", true);
        add(nthWeekday(year, 1, 1, 3), 'Martin Luther King Jr. Day', true);
        break;
      case 2:
        add(2, 'Groundhog Day');
        add(12, "Lincoln's Birthday");
        add(14, "Valentine's Day");
        add(nthWeekday(year, 2, 1, 3), "Presidents' Day", true);
        break;
      case 3:
        add(nthWeekday(year, 3, 0, 2), 'Daylight Saving Time Begins');
        add(8, "International Women's Day");
        add(17, "St. Patrick's Day");
        add(20, 'First Day of Spring');
        break;
      case 4:
        add(1, "April Fools' Day");
        add(15, 'Tax Day');
        add(22, 'Earth Day');
        break;
      case 5:
        add(1, 'May Day');
        add(5, 'Cinco de Mayo');
        add(nthWeekday(year, 5, 0, 2), "Mother's Day");
        add(lastWeekday(year, 5, 1), 'Memorial Day', true);
        break;
      case 6:
        add(14, 'Flag Day');
        add(nthWeekday(year, 6, 0, 3), "Father's Day");
        add(19, 'Juneteenth', true);
        add(21, 'First Day of Summer');
        break;
      case 7:
        add(4, 'Independence Day', true);
        break;
      case 8:
        add(19, 'National Aviation Day');
        add(26, "Women's Equality Day");
        break;
      case 9:
        add(nthWeekday(year, 9, 1, 1), 'Labor Day', true);
        add(11, 'Patriot Day');
        add(17, 'Constitution Day');
        add(22, 'First Day of Fall');
        break;
      case 10:
        add(nthWeekday(year, 10, 1, 2), 'Columbus Day', true);
        add(31, 'Halloween');
        break;
      case 11:
        add(nthWeekday(year, 11, 0, 1), 'Daylight Saving Time Ends');
        if (year % 2 === 0) add(nthWeekday(year, 11, 1, 1) + 1, 'Election Day');
        add(11, 'Veterans Day', true);
        add(thanksgiving, 'Thanksgiving Day', true);
        add(thanksgiving + 1, 'Black Friday');
        break;
      case 12:
        add(21, 'First Day of Winter');
        add(24, 'Christmas Eve');
        add(25, 'Christmas Day', true);
        add(26, 'Kwanzaa Begins');
        add(31, "New Year's Eve");
        break;
    }
    // Movable Christian observances land in Feb/Mar/Apr
    if (ashWed.month === month && ashWed.year === year) add(ashWed.day, 'Ash Wednesday');
    if (palm.month === month) add(palm.day, 'Palm Sunday');
    if (goodFri.month === month) add(goodFri.day, 'Good Friday');
    if (e.month === month) add(e.day, 'Easter Sunday');

    out.sort(function (a, b) { return a.day - b.day || (b.federal ? 1 : 0) - (a.federal ? 1 : 0); });
    return out;
  }

  function federalFor(year) {
    var list = [];
    for (var m = 1; m <= 12; m++) {
      holidaysFor(year, m).forEach(function (h) {
        if (h.federal) list.push({ month: m, day: h.day, name: h.name });
      });
    }
    return list;
  }

  root.CalHolidays = {
    dow: dow,
    daysInMonth: daysInMonth,
    nthWeekday: nthWeekday,
    lastWeekday: lastWeekday,
    easter: easter,
    holidaysFor: holidaysFor,
    federalFor: federalFor,
    MONTHS: ['January', 'February', 'March', 'April', 'May', 'June', 'July',
      'August', 'September', 'October', 'November', 'December'],
    DAYS: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    DAYS_SHORT: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  };
})(window);
