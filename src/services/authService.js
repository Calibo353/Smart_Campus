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
    const token = signToken(user, this.buildMeta(profile));
    return { token, user: profile };
  },

  buildMeta(profile) {
    if (profile.student) {
      return {
        firstName: profile.student.first_name,
        lastName: profile.student.last_name,
        department: profile.student.department,
        year: profile.student.year,
        rollNumber: profile.student.roll_number,
        phone: profile.student.phone
      };
    }
    if (profile.staff) {
      return {
        firstName: profile.staff.first_name,
        lastName: profile.staff.last_name,
        department: profile.staff.department,
        designation: profile.staff.role,
        phone: profile.staff.phone
      };
    }
    return null;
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
    const token = signToken(user, this.buildMeta(profile));
    return { token, user: profile };
  },

  getUserProfile(reqUser) {
    let dbUser = userDao.findByEmail(reqUser.email) || userDao.findById(reqUser.user_id);

    // Rehydrate self-registered user on fresh serverless instances (e.g. Vercel /tmp cold start)
    if (!dbUser && reqUser.meta) {
      try {
        if (reqUser.role === 'student' && reqUser.meta.rollNumber) {
          campusService.createStudent({
            firstName: reqUser.meta.firstName,
            lastName: reqUser.meta.lastName,
            email: reqUser.email,
            phone: reqUser.meta.phone,
            department: reqUser.meta.department || 'CSE',
            year: reqUser.meta.year || 1,
            rollNumber: reqUser.meta.rollNumber
          });
        } else if (reqUser.role === 'faculty') {
          campusService.createStaffMember({
            firstName: reqUser.meta.firstName,
            lastName: reqUser.meta.lastName,
            email: reqUser.email,
            phone: reqUser.meta.phone,
            department: reqUser.meta.department || 'CSE',
            role: reqUser.meta.designation || 'Assistant Professor'
          });
        }
        dbUser = userDao.findByEmail(reqUser.email);
      } catch {
        dbUser = userDao.findByEmail(reqUser.email);
      }
    }

    const effectiveUser = dbUser || reqUser;
    if (dbUser && reqUser && typeof reqUser === 'object') {
      reqUser.user_id = dbUser.user_id;
    }

    const base = {
      user_id: effectiveUser.user_id,
      name: effectiveUser.name,
      email: effectiveUser.email,
      role: effectiveUser.role
    };
    if (effectiveUser.role === 'student') {
      base.student = studentDao.findByUserId(effectiveUser.user_id);
    } else if (effectiveUser.role === 'faculty') {
      base.staff = staffDao.findByUserId(effectiveUser.user_id);
    }
    return base;
  }
};
