const express = require('express');
const router = express.Router();
const { register, login, getMe, getProfile, updateAvatar, forgotPassword, resetPassword, changePassword } = require('../controllers/authController');
const { verifyToken } = require('../middlewares/auth');
const { uploadAvatar, handleAvatarUploadError } = require('../middlewares/upload');

router.post('/register', register);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.post('/change-password', verifyToken, changePassword);
router.get('/me', verifyToken, getMe);
router.get('/profile', verifyToken, getProfile);
router.patch('/avatar', verifyToken, uploadAvatar.single('avatar'), handleAvatarUploadError, updateAvatar);

module.exports = router;
