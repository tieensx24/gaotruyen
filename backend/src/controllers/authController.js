const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const {
  User,
  Favorite,
  ReadingHistory,
  Comment,
  Manga,
  Chapter,
  Category,
  CommentSticker,
} = require('../models');
const {
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
} = require('../config/cloudinary');
require('dotenv').config();

const register = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password)
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin' });

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser)
      return res.status(400).json({ message: 'Email đã được sử dụng' });

    const existingUsername = await User.findOne({ where: { username } });
    if (existingUsername)
      return res.status(400).json({ message: 'Tên đăng nhập đã được sử dụng' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ username, email, password: hashedPassword });

    res.status(201).json({ message: 'Đăng ký thành công', userId: user.id });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user)
      return res.status(400).json({ message: 'Email không tồn tại' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(400).json({ message: 'Mật khẩu không đúng' });

    const token = jwt.sign(
      { id: user.id, username: user.username, role_id: user.role_id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Đăng nhập thành công',
      token,
      user: { id: user.id, username: user.username, email: user.email, avatar: user.avatar, role_id: user.role_id }
    });
  } catch (error) {
    console.error('LỖI DANG NHAP:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const getMe = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] }
    });
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const mangaSummaryInclude = [
  {
    model: Category,
    through: { attributes: [] },
  },
  {
    model: Chapter,
    attributes: ['id', 'chapter_number', 'slug', 'title', 'view_count', 'created_at'],
  },
];

const getProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findByPk(userId, {
      attributes: ['id', 'username', 'email', 'avatar', 'role_id', 'created_at'],
    });

    if (!user) return res.status(404).json({ message: 'Không tìm thấy tài khoản' });

    const [favorites, history, comments, favoriteCount, historyCount, commentCount] = await Promise.all([
      Favorite.findAll({
        where: { user_id: userId },
        include: [
          {
            model: Manga,
            attributes: ['id', 'title', 'slug', 'author', 'status', 'cover_image', 'view_count'],
            include: mangaSummaryInclude,
          },
        ],
        order: [['created_at', 'DESC']],
        limit: 8,
      }),
      ReadingHistory.findAll({
        where: { user_id: userId },
        include: [
          {
            model: Manga,
            attributes: ['id', 'title', 'slug', 'author', 'status', 'cover_image', 'view_count'],
            include: [{ model: Category, through: { attributes: [] } }],
          },
          {
            model: Chapter,
            attributes: ['id', 'chapter_number', 'slug', 'title', 'chapter_type', 'view_count', 'created_at'],
          },
        ],
        order: [['updated_at', 'DESC']],
        limit: 8,
      }),
      Comment.findAll({
        where: { user_id: userId, status: 'visible' },
        include: [
          {
            model: Manga,
            attributes: ['id', 'title', 'slug', 'cover_image'],
          },
          {
            model: Chapter,
            attributes: ['id', 'chapter_number', 'slug', 'title'],
          },
          {
            model: CommentSticker,
            as: 'Sticker',
            attributes: ['id', 'name', 'image_url'],
          },
        ],
        order: [['created_at', 'DESC']],
        limit: 10,
      }),
      Favorite.count({ where: { user_id: userId } }),
      ReadingHistory.count({ where: { user_id: userId } }),
      Comment.count({ where: { user_id: userId, status: 'visible' } }),
    ]);

    res.json({
      user,
      stats: {
        favorites: favoriteCount,
        reading_history: historyCount,
        comments: commentCount,
      },
      favorites,
      history,
      comments,
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const updateAvatar = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ message: 'Không tìm thấy tài khoản' });

    if (!req.file) {
      return res.status(400).json({ message: 'Vui lòng chọn file ảnh để tải lên làm avatar' });
    }

    if (!isCloudinaryConfigured()) {
      return res.status(500).json({ message: 'Cloudinary chưa được cấu hình' });
    }

    const result = await uploadBufferToCloudinary(req.file.buffer, {
      folder: 'doctruyen_avatars',
      transformation: [
        { width: 400, height: 400, crop: 'fill', gravity: 'face' }
      ]
    });
    const avatarUrl = result.secure_url;

    await user.update({ avatar: avatarUrl });

    res.json({
      message: 'Cập nhật avatar thành công',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        role_id: user.role_id,
        created_at: user.created_at,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const crypto = require('crypto');

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Vui lòng cung cấp email' });
    }

    const user = await User.findOne({ where: { email: email.trim() } });
    if (!user) {
      return res.status(400).json({ message: 'Không tìm thấy tài khoản với email này' });
    }

    // Tạo token ngẫu nhiên
    const token = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 3600000); // 1 giờ sau

    // Lưu vào user
    await user.update({
      reset_token: token,
      reset_token_expires: expires
    });

    // Tạo link reset mật khẩu
    const origin = req.headers.origin || 'http://localhost:5173';
    const resetLink = `${origin}/reset-password?token=${token}`;

    // In trực tiếp ra console
    console.log('\n==================================================');
    console.log('🔑 YÊU CẦU ĐẶT LẠI MẬT KHẨU (FORGOT PASSWORD)');
    console.log(`Email: ${user.email}`);
    console.log(`Reset Token: ${token}`);
    console.log(`Reset Link: ${resetLink}`);
    console.log('==================================================\n');

    // Trả về response kèm link cho môi trường local để dễ test
    res.json({
      message: 'Yêu cầu đặt lại mật khẩu đã được xử lý thành công.',
      devResetLink: resetLink
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) {
      return res.status(400).json({ message: 'Vui lòng cung cấp đầy đủ thông tin (token và mật khẩu mới)' });
    }

    const { Op } = require('sequelize');
    const user = await User.findOne({
      where: {
        reset_token: token,
        reset_token_expires: {
          [Op.gt]: new Date()
        }
      }
    });

    if (!user) {
      return res.status(400).json({ message: 'Đường dẫn đặt lại mật khẩu không hợp lệ hoặc đã hết hạn' });
    }

    // Hash mật khẩu mới
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Cập nhật và xóa token
    await user.update({
      password: hashedPassword,
      reset_token: null,
      reset_token_expires: null
    });

    res.json({ message: 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Vui lòng cung cấp mật khẩu hiện tại và mật khẩu mới' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Mật khẩu mới phải có ít nhất 6 ký tự' });
    }

    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản' });
    }

    // Kiểm tra mật khẩu hiện tại
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Mật khẩu hiện tại không chính xác' });
    }

    // Mã hóa mật khẩu mới
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await user.update({ password: hashedPassword });

    res.json({ message: 'Đổi mật khẩu thành công!' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

module.exports = { register, login, getMe, getProfile, updateAvatar, forgotPassword, resetPassword, changePassword };

