import bcrypt from 'bcryptjs';
import { userDao } from '../dao/userDao.js';
import { studentDao } from '../dao/studentDao.js';
import { staffDao } from '../dao/staffDao.js';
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
