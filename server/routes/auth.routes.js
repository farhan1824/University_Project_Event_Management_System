const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Department = require('../models/Department');
const TeamMembership = require('../models/TeamMembership');
const ActivityLog = require('../models/ActivityLog');
const { authMiddleware, requireRole, JWT_SECRET } = require('../middleware/auth');

const Event = require('../models/Event');

// Get registered users (Scoped to accessible events for EVENT_CREATOR, or role-based)
router.get('/users', authMiddleware, async (req, res) => {
  try {
    let userFilter = {};

    if (req.user.role === 'MASTER_ADMIN') {
      // Find all users who are currently under someone (members or leaders in any department)
      const allMemberships = await TeamMembership.find().select('userId').lean();
      const allDepts = await Department.find({ leaderId: { $ne: null } }).select('leaderId').lean();

      const underSomeoneUserIds = new Set();
      allMemberships.forEach(m => {
        if (m.userId) underSomeoneUserIds.add(m.userId.toString());
      });
      allDepts.forEach(d => {
        if (d.leaderId) underSomeoneUserIds.add(d.leaderId.toString());
      });

      // Master Admin ONLY sees users who are NOT under someone, OR who are already EVENT_CREATOR
      userFilter = {
        $and: [
          { role: { $ne: 'MASTER_ADMIN' } },
          {
            $or: [
              { role: 'EVENT_CREATOR' },
              {
                _id: { $nin: Array.from(underSomeoneUserIds) },
                role: 'WORKER'
              }
            ]
          }
        ]
      };
    } else if (req.user.role === 'EVENT_CREATOR') {
      // Find all events owned by or collaborated with this creator
      const myEvents = await Event.find({
        $or: [
          { createdBy: req.user._id },
          { collaborators: req.user._id }
        ]
      }).select('_id collaborators createdBy').lean();

      const myEventIds = myEvents.map(e => e._id);

      // Find departments & memberships in accessible events
      const depts = await Department.find({ eventId: { $in: myEventIds } }).lean();
      const membs = await TeamMembership.find({ eventId: { $in: myEventIds } }).lean();

      const allowedUserIds = new Set();
      allowedUserIds.add(req.user._id.toString());

      // Add collaborators & creators of accessible events
      myEvents.forEach(e => {
        if (e.createdBy) allowedUserIds.add(e.createdBy.toString());
        if (Array.isArray(e.collaborators)) {
          e.collaborators.forEach(c => allowedUserIds.add(c.toString()));
        }
      });

      // Add leaders
      depts.forEach(d => {
        if (d.leaderId) allowedUserIds.add(d.leaderId.toString());
      });

      // Add members
      membs.forEach(m => {
        if (m.userId) allowedUserIds.add(m.userId.toString());
      });

      // Find all workers that are NOT exclusively tied to other creators' private events (available pool)
      const otherEvents = await Event.find({ _id: { $nin: myEventIds } }).select('_id').lean();
      const otherEventIds = otherEvents.map(e => e._id);
      const otherMembs = await TeamMembership.find({ eventId: { $in: otherEventIds } }).select('userId').lean();
      const otherDepts = await Department.find({ eventId: { $in: otherEventIds } }).select('leaderId').lean();

      const privateOtherUserIds = new Set();
      otherMembs.forEach(m => { if (m.userId) privateOtherUserIds.add(m.userId.toString()); });
      otherDepts.forEach(d => { if (d.leaderId) privateOtherUserIds.add(d.leaderId.toString()); });

      // Keep only users that are in my events OR not locked to another creator's private event
      userFilter = {
        $or: [
          { _id: { $in: Array.from(allowedUserIds) } },
          { _id: { $nin: Array.from(privateOtherUserIds) } }
        ]
      };
    }

    const users = await User.find(userFilter).lean();
    const departments = await Department.find().lean();
    const memberships = await TeamMembership.find().lean();

    const enrichedUsers = users.map(u => {
      const uIdStr = u._id.toString();

      // Find departments where user is Team Leader
      const leadingDepts = departments
        .filter(d => d.leaderId && d.leaderId.toString() === uIdStr)
        .map(d => ({
          id: d._id.toString(),
          name: d.name,
          eventId: d.eventId ? d.eventId.toString() : null
        }));

      // Find departments where user is a team member
      const memberDepts = memberships
        .filter(m => m.userId && m.userId.toString() === uIdStr)
        .map(m => {
          const dept = departments.find(d => d._id.toString() === m.departmentId.toString());
          return dept ? { id: dept._id.toString(), name: dept.name, eventId: dept.eventId ? dept.eventId.toString() : null } : null;
        }).filter(Boolean);

      return {
        ...u,
        id: u._id.toString(),
        leadingDepartments: leadingDepts,
        memberDepartments: memberDepts
      };
    });

    res.json({ success: true, data: enrichedUsers });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch users' });
  }
});

// Get current authenticated user profile
router.get('/me', authMiddleware, (req, res) => {
  res.json({ success: true, data: req.user });
});

// Real User Login / Register / Sync with Firebase
router.post('/login', async (req, res) => {
  try {
    const { email, name, phone, avatar, uid } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    let user = await User.findOne({
      $or: [
        { email: normalizedEmail },
        ...(uid ? [{ authId: uid }] : [])
      ]
    });

    const adminEmail = (process.env.ADMIN_EMAIL || 'test123@test.com').toLowerCase().trim();
    const isMasterAdmin = normalizedEmail === adminEmail;

    if (!user) {
      // Designated Admin email is MASTER_ADMIN, all other users register as WORKER (no auto first-user creator)
      const assignedRole = isMasterAdmin ? 'MASTER_ADMIN' : 'WORKER';

      user = await User.create({
        authId: uid || null,
        name: name || email.split('@')[0],
        email: normalizedEmail,
        phone: phone || null,
        role: assignedRole,
        avatar: avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name || email)}`,
        status: 'ACTIVE'
      });

      console.log(`[Auth MongoDB] Created user: ${user.name} (${user.email}) as ${user.role}`);
    } else {
      // Update details if provided
      let changed = false;
      if (isMasterAdmin && user.role !== 'MASTER_ADMIN') {
        user.role = 'MASTER_ADMIN';
        changed = true;
      }
      if (uid && !user.authId) { user.authId = uid; changed = true; }
      if (avatar && !user.avatar) { user.avatar = avatar; changed = true; }
      if (name && user.name === user.email.split('@')[0]) { user.name = name; changed = true; }

      if (changed) {
        await user.save();
      }
    }

    // Generate cryptographically signed JWT token with 7-day expiration
    const token = jwt.sign(
      {
        id: user._id.toString(),
        email: user.email,
        role: user.role
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      data: user,
      token,
      message: 'Authenticated successfully'
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Authentication error' });
  }
});

// Role Management (Master Admin promotes Event Creators; Event Creators manage Team Leaders)
router.put('/users/:id/role', authMiddleware, requireRole('MASTER_ADMIN', 'EVENT_CREATOR'), async (req, res) => {
  try {
    const { role } = req.body;
    
    // Server-side validation for allowed roles
    const validRoles = ['EVENT_CREATOR', 'TEAM_LEADER', 'WORKER'];
    if (!validRoles.includes(role)) {
      console.warn(`[SECURITY ALERT] [Invalid Role Assignment Attempt] User ${req.user.email} attempted to assign invalid role: ${role}`);
      return res.status(400).json({ success: false, message: `Invalid role. Must be one of: ${validRoles.join(', ')}` });
    }

    const targetUser = await User.findById(req.params.id);

    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Only MASTER_ADMIN can promote a user to EVENT_CREATOR
    if (role === 'EVENT_CREATOR' && req.user.role !== 'MASTER_ADMIN') {
      console.warn(`[SECURITY ALERT] [Unauthorized Promotion Attempt] Non-admin ${req.user.email} attempted to promote ${targetUser.email} to EVENT_CREATOR`);
      return res.status(403).json({ success: false, message: 'Only the Master Admin can appoint Event Creators' });
    }

    // Only MASTER_ADMIN can demote an EVENT_CREATOR
    if (targetUser.role === 'EVENT_CREATOR' && role !== 'EVENT_CREATOR' && req.user.role !== 'MASTER_ADMIN') {
      console.warn(`[SECURITY ALERT] [Unauthorized Demotion Attempt] Non-admin ${req.user.email} attempted to demote ${targetUser.email} from EVENT_CREATOR`);
      return res.status(403).json({ success: false, message: 'Only the Master Admin can demote Event Creators' });
    }

    // Target cannot be changed to MASTER_ADMIN via API
    if (role === 'MASTER_ADMIN') {
      console.warn(`[SECURITY ALERT] [Master Admin Takeover Attempt] ${req.user.email} attempted to assign MASTER_ADMIN to ${targetUser.email}`);
      return res.status(403).json({ success: false, message: 'Master Admin role cannot be assigned via API' });
    }

    targetUser.role = role;
    await targetUser.save();

    // Log Activity
    await ActivityLog.create({
      eventId: null,
      userId: req.user._id,
      userName: req.user.name,
      action: 'ROLE_UPDATED',
      details: `Updated role of ${targetUser.name} to ${role}`
    });

    res.json({
      success: true,
      data: targetUser,
      message: `${targetUser.name} has been updated to ${role.replace('_', ' ')}`
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to update user role' });
  }
});

// Update personal profile
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { name, phone, avatar } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (avatar) user.avatar = avatar;

    await user.save();
    res.json({ success: true, data: user, message: 'Profile updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
});

module.exports = router;
