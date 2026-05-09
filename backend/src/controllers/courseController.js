const Course = require('../models/Course');
const User = require('../models/User');
const Notification = require('../models/Notification');

// @desc    Create a new course
// @route   POST /api/courses
const createCourse = async (req, res) => {
  try {
    const { title, description, subject, department, semester, schedule } = req.body;

    const course = await Course.create({
      title,
      description,
      subject,
      department,
      semester,
      schedule,
      teacher: req.user.id,
    });

    // Notify all students about the new course
    try {
      const students = await User.find({ role: 'student' }).select('_id');
      const notifications = students.map(s => ({
        recipient: s._id,
        sender: req.user.id,
        type: 'announcement',
        title: `New Course Available: ${title}`,
        message: `${req.user.name} has created a new course "${title}" (${subject}). Enroll now!`,
        priority: 'medium',
      }));
      if (notifications.length > 0) {
        await Notification.insertMany(notifications);
      }
    } catch (notifErr) {
      console.log('Notification send failed (non-critical):', notifErr.message);
    }

    res.status(201).json({ success: true, course });
  } catch (error) {
    console.error('Create course error:', error);
    res.status(500).json({ success: false, message: 'Error creating course' });
  }
};

// @desc    Get all courses (with filters)
// @route   GET /api/courses
const getCourses = async (req, res) => {
  try {
    const { department, subject, teacher } = req.query;
    const filter = {};

    if (department) filter.department = department;
    if (subject) filter.subject = new RegExp(subject, 'i');
    if (teacher) filter.teacher = teacher;

    // Teachers see their own courses, admin/student/parent see ALL courses
    // Students need to see all so they can enroll; enrolled status is shown on frontend
    if (req.user.role === 'teacher') {
      filter.teacher = req.user.id;
    }
    // Admin, student, and parent see all courses (no filter restriction)

    const courses = await Course.find(filter)
      .populate('teacher', 'name email avatar')
      .populate('students', 'name email avatar')
      .sort('-createdAt');

    res.json({ success: true, count: courses.length, courses });
  } catch (error) {
    console.error('Get courses error:', error);
    res.status(500).json({ success: false, message: 'Error fetching courses' });
  }
};

// @desc    Get single course
// @route   GET /api/courses/:id
const getCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('teacher', 'name email avatar')
      .populate('students', 'name email avatar');

    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    res.json({ success: true, course });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching course' });
  }
};

// @desc    Enroll student in course
// @route   POST /api/courses/:id/enroll
const enrollStudent = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    const studentId = req.user.role === 'admin' ? req.body.studentId : req.user.id;

    if (course.students.includes(studentId)) {
      return res.status(400).json({ success: false, message: 'Already enrolled' });
    }

    course.students.push(studentId);
    await course.save();

    await User.findByIdAndUpdate(studentId, {
      $addToSet: { enrolledCourses: course._id },
    });

    // Return populated course
    const populated = await Course.findById(course._id)
      .populate('teacher', 'name email avatar')
      .populate('students', 'name email avatar');

    res.json({ success: true, message: 'Enrolled successfully', course: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error enrolling in course' });
  }
};

// @desc    Update course
// @route   PUT /api/courses/:id
const updateCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    // Only teacher who created or admin can update
    if (course.teacher.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const updated = await Course.findByIdAndUpdate(req.params.id, req.body, {
      new: true, runValidators: true,
    });

    res.json({ success: true, course: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating course' });
  }
};

// @desc    Delete course
// @route   DELETE /api/courses/:id
const deleteCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    if (course.teacher.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await course.deleteOne();
    res.json({ success: true, message: 'Course deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting course' });
  }
};

module.exports = { createCourse, getCourses, getCourse, enrollStudent, updateCourse, deleteCourse };
