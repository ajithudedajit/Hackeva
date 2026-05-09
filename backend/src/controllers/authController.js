const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' });
};

// @desc    Register user
// @route   POST /api/auth/register
const register = async (req, res) => {
  try {
    const { name, email, password, role, phone, college, department } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'User already exists with this email' });
    }

    // Teachers need admin approval
    const isApproved = role !== 'teacher';

    const user = await User.create({
      name, email, password, role, phone, college, department,
      isApproved,
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        college: user.college,
        department: user.department,
        isApproved: user.isApproved,
        language: user.language,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, message: 'Server error during registration' });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (!user.isApproved) {
      return res.status(403).json({ success: false, message: 'Account pending approval from admin' });
    }

    // Update last active
    user.lastActive = Date.now();
    await user.save({ validateBeforeSave: false });

    const token = generateToken(user._id);

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        college: user.college,
        department: user.department,
        isApproved: user.isApproved,
        language: user.language,
        enrolledCourses: user.enrolledCourses,
        children: user.children,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Server error during login' });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('enrolledCourses', 'title subject')
      .populate('children', 'name email');

    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
const updateProfile = async (req, res) => {
  try {
    const { name, phone, language, avatar, college, department } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { name, phone, language, avatar, college, department },
      { new: true, runValidators: true }
    );

    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const googleLogin = async (req, res) => {
  try {
    const { idToken, role } = req.body;

    if (!idToken) {
      return res.status(400).json({ success: false, message: 'Firebase ID token is required' });
    }

    // Verify the Firebase ID token
    const admin = require('../config/firebase');
    let decodedToken;
    try {
      decodedToken = await admin.auth().verifyIdToken(idToken);
    } catch (verifyError) {
      console.error('Firebase token verification failed:', verifyError);
      return res.status(401).json({ success: false, message: 'Invalid or expired Google token' });
    }

    const { uid, email, name, picture } = decodedToken;

    // Check if user already exists
    let user = await User.findOne({ email });

    if (user) {
      // Link Google ID if user exists but signed up with local auth
      if (!user.googleId) {
        user.googleId = uid;
        user.authProvider = 'google';
        if (picture && !user.avatar) user.avatar = picture;
        await user.save({ validateBeforeSave: false });
      }

      if (!user.isApproved) {
        return res.status(403).json({ success: false, message: 'Account pending approval from admin' });
      }

      // Update last active
      user.lastActive = Date.now();
      await user.save({ validateBeforeSave: false });
    } else {
      // Create new user from Google profile
      const userRole = role && ['student', 'teacher', 'parent'].includes(role) ? role : 'student';
      user = await User.create({
        name: name || email.split('@')[0],
        email,
        googleId: uid,
        authProvider: 'google',
        avatar: picture || '',
        role: userRole,
        isApproved: userRole !== 'teacher',
        isVerified: true,
      });
    }

    const token = generateToken(user._id);

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        college: user.college,
        department: user.department,
        isApproved: user.isApproved,
        language: user.language,
        enrolledCourses: user.enrolledCourses,
        children: user.children,
      },
    });
  } catch (error) {
    console.error('Google login error:', error);
    res.status(500).json({ success: false, message: 'Server error during Google login' });
  }
};

module.exports = { register, login, getMe, updateProfile, googleLogin };
