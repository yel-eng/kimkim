(function () {
  function findStudent(db, record) {
    const students = (db && db.students) || [];
    if (record && record.studentCode) {
      const byCode = students.find(s => String(s.code) === String(record.studentCode));
      if (byCode) return byCode;
    }
    if (record && record.userId !== undefined && record.userId !== null) {
      return students.find(s => String(s.id) === String(record.userId)) || null;
    }
    return null;
  }

  window.KIMKIM_ATT = {
    normalizeRecord(db, rec) {
      const stu = findStudent(db, rec);
      return Object.assign({}, rec, {
        type: rec.type || 'student',
        studentCode: rec.studentCode || (stu ? String(stu.code) : ''),
        userId: rec.userId !== undefined ? rec.userId : (stu ? stu.id : null)
      });
    },

    upsertStudentAttendance(db, studentId, date, status, notes) {
      if (!db.attendance) db.attendance = [];
      const stu = (db.students || []).find(s => String(s.id) === String(studentId));
      const studentCode = stu ? String(stu.code) : '';

      const idx = db.attendance.findIndex(a => {
        if (String(a.date) !== String(date)) return false;
        const matchCode = studentCode && a.studentCode && String(a.studentCode) === studentCode;
        const matchId = a.type === 'student' && String(a.userId) === String(studentId);
        return Boolean(matchCode || matchId);
      });

      const rec = this.normalizeRecord(db, {
        id: idx !== -1 ? db.attendance[idx].id : (Date.now() + Math.floor(Math.random() * 1e5)),
        type: 'student',
        userId: stu ? stu.id : studentId,
        studentCode: studentCode,
        date: date,
        status: status,
        notes: notes || ''
      });

      if (idx !== -1) {
        db.attendance[idx] = rec;
      } else {
        db.attendance.push(rec);
      }
      return rec;
    },

    filterForParent(db, studentCode, monthPrefix) {
      const students = (db && db.students) || [];
      const stu = students.find(s => String(s.code) === String(studentCode));
      const list = (db && db.attendance) || [];

      return list.filter(a => {
        if (monthPrefix && (!a.date || String(a.date).indexOf(monthPrefix) !== 0)) return false;
        const matchCode = a.studentCode && String(a.studentCode) === String(studentCode);
        const matchId = stu && a.type === 'student' && String(a.userId) === String(stu.id);
        return Boolean(matchCode || matchId);
      });
    }
  };
})();
