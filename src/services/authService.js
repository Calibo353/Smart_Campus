import bcrypt from 'bcryptjs';
import { userDao } from '../dao/userDao.js';
import { studentDao } from '../dao/studentDao.js';
import { staffDao } from '../dao/staffDao.js';
import { campusService } from './campusService.js';
import { signToken } from '../middleware/auth.js';

export const authService = {
  login(email, password) {
    const user = userDao.findByEmail(email);
    if (!user) {
      throw Object.assign(new Error('Invalid email or password'), { status: 401 });
    }
    const valid = bcrypt.compareSync(password, user.password_hash);
    if (!valid) {
      throw Object.assign(new Error('Invalid email or password'), { status: 401 });
    }
    const profile = this.getUserProfile(user);
    const token = signToken(user);
    return { token, user: profile };
  },

  register(payload) {
    const role = (payload.role || 'student').toLowerCase();
    if (!['student', 'faculty'].includes(role)) {
      throw Object.assign(new Error('Self-registration is only available for Student and Faculty accounts'), { status: 403 });
    }
    const { firstName, lastName, email, password, phone, department, year, rollNumber, designation } = payload;
    if (!firstName || !lastName || !email || !password || !department) {
      throw Object.assign(new Error('Please fill in all required account fields'), { status: 400 });
    }
    if (String(password).length < 6) {
      throw Object.assign(new Error('Password must be at least 6 characters'), { status: 400 });
    }

    if (role === 'student') {
      if (!rollNumber) {
        throw Object.assign(new Error('Roll number is required for student accounts'), { status: 400 });
      }
      campusService.createStudent({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone,
        department,
        year: Number(year || 1),
        rollNumber: rollNumber.trim(),
        password
      });
    } else {
      campusService.createStaffMember({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone,
        department,
        role: (designation || 'Assistant Professor').trim(),
        password
      });
    }

    const user = userDao.findByEmail(email.trim());
    const profile = this.getUserProfile(user);
    const token = signToken(user);
    return { token, user: profile };
  },

  getUserProfile(user) {
    const base = {
      user_id: user.user_id,
      name: user.name,
      email: user.email,
      role: user.role
    };
    if (user.role === 'student') {
      base.student = studentDao.findByUserId(user.user_id);
    } else if (user.role === 'faculty') {
      base.staff = staffDao.findByUserId(user.user_id);
    }
    return base;
  }
};
