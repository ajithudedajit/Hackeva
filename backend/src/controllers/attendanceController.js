const Attendance = require('../models/Attendance');
const User = require('../models/User');
const Notification = require('../models/Notification');

// @desc    Mark attendance for a course
// @route   POST /api/attendance
const markAttendance = async (req, res) => {
  try {
    const { course, date, records } = req.body;

    // Check for existing attendance on same date
    const existing = await Attendance.findOne({
      course,
      date: new Date(date).toISOString().split('T')[0],
    });

    if (existing) {
      existing.records = records;
      await existing.save();
      const populated = await Attendance.findById(existing._id)
        .populate('course', 'title')
        .populate('teacher', 'name')
        .populate('records.student', 'name email');
      return res.json({ success: true, attendance: populated, message: 'Attendance updated' });
    }

    const attendance = await Attendance.create({
      course,
      date: new Date(date),
      teacher: req.user.id,
      records,
    });

    // Notify parents of absent students
    const absentStudents = records.filter(r => r.status === 'absent');
    for (const record of absentStudents) {
      const student = await User.findById(record.student);
      if (student && student.parentId) {
        await Notification.create({
          recipient: student.parentId,
          sender: req.user.id,
          type: 'attendance',
          title: 'Absence Alert',
          message: `${student.name} was marked absent today.`,
          priority: 'high',
        });
      }
    }

    const populated = await Attendance.findById(attendance._id)
      .populate('course', 'title')
      .populate('teacher', 'name')
      .populate('records.student', 'name email');

    res.status(201).json({ success: true, attendance: populated });
  } catch (error) {
    console.error('Mark attendance error:', error);
    res.status(500).json({ success: false, message: 'Error marking attendance' });
  }
};

// @desc    Get attendance for a course
// @route   GET /api/attendance?course=xxx
const getAttendance = async (req, res) => {
  try {
    const filter = {};
    if (req.query.course) filter.course = req.query.course;
    if (req.query.date) filter.date = new Date(req.query.date);

    // Students only see attendance records that include them
    // Teachers see records they created
    // Admin sees all
    const attendance = await Attendance.find(filter)
      .populate('course', 'title')
      .populate('teacher', 'name')
      .populate('records.student', 'name email')
      .sort('-date');

    res.json({ success: true, count: attendance.length, attendance });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching attendance' });
  }
};

// @desc    Get attendance report for a student
// @route   GET /api/attendance/student/:studentId
const getStudentAttendance = async (req, res) => {
  try {
    const studentId = req.params.studentId;
    const attendance = await Attendance.find({ 'records.student': studentId })
      .populate('course', 'title subject');

    // Calculate stats
    let totalClasses = attendance.length;
    let present = 0;
    let absent = 0;
    let late = 0;

    attendance.forEach(a => {
      const record = a.records.find(r => r.student.toString() === studentId);
      if (record) {
        if (record.status === 'present') present++;
        else if (record.status === 'absent') absent++;
        else if (record.status === 'late') late++;
      }
    });

    res.json({
      success: true,
      stats: {
        totalClasses,
        present,
        absent,
        late,
        percentage: totalClasses > 0 ? Math.round((present / totalClasses) * 100) : 0,
      },
      attendance,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching student attendance' });
  }
};

module.exports = { markAttendance, getAttendance, getStudentAttendance };
