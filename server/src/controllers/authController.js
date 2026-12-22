const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models/repository');
const { JWT_SECRET } = require('../middleware/auth');

exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(400).json({ error: 'A user with this email address already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const totalUsers = await User.countDocuments();

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role: totalUsers === 0 ? 'lead_analyst' : 'analyst',
      createdAt: new Date()
    });

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      message: 'Account created successfully.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('[AuthController.register] Error:', error);
    return res.status(500).json({ error: 'Server error during registration.' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      message: 'Logged in successfully.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('[AuthController.login] Error:', error);
    return res.status(500).json({ error: 'Server error during login.' });
  }
};

function isGuestLoginEnabled() {
  if (process.env.ALLOW_GUEST_LOGIN === 'true') return true;
  if (process.env.ALLOW_GUEST_LOGIN === 'false') return false;
  return process.env.NODE_ENV !== 'production';
}

exports.getAuthConfig = async (req, res) => {
  return res.json({ guestLoginEnabled: isGuestLoginEnabled() });
};

exports.guestLogin = async (req, res) => {
  try {
    if (!isGuestLoginEnabled()) {
      return res.status(403).json({
        error: 'Quick workspace login is disabled in production. Please sign in with your email and password.'
      });
    }
    const workspaceEmail = process.env.DEFAULT_ADMIN_EMAIL || 'analyst@marketsignal.ai';
    let user = await User.findOne({ email: workspaceEmail });

    if (!user) {
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash('Analyst2026!', salt);
      user = await User.create({
        name: 'Dr. Evelyn Vance (Lead Analyst)',
        email: workspaceEmail,
        passwordHash,
        role: 'lead_analyst',
        createdAt: new Date()
      });
    }

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      message: 'Signed in as Lead Analyst.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('[AuthController.guestLogin] Error:', error);
    return res.status(500).json({ error: 'Failed to initialize analyst session.' });
  }
};

exports.me = async (req, res) => {
  return res.json({ user: req.user });
};

exports.listUsers = async (req, res) => {
  try {
    const users = await User.find({}, { createdAt: -1 });
    return res.json(users.map(u => ({
      id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      createdAt: u.createdAt
    })));
  } catch (error) {
    return res.status(500).json({ error: 'Failed to list workspace users.' });
  }
};

exports.updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    if (!['analyst', 'lead_analyst', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role. Allowed: analyst, lead_analyst, admin.' });
    }
    const updated = await User.findByIdAndUpdate(id, { role });
    if (!updated) return res.status(404).json({ error: 'User not found.' });
    return res.json({
      message: `Updated ${updated.email} role to ${role}.`,
      user: { id: updated._id, name: updated.name, email: updated.email, role: updated.role }
    });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to update user role.' });
  }
};
