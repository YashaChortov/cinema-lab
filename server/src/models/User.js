import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Введите корректный email']
    },
    passwordHash: { type: String, select: false },
    googleId: { type: String, unique: true, sparse: true, default: undefined },
    role: { type: String, enum: ['user', 'admin'], default: 'user' }
  },
  { timestamps: true }
);

userSchema.pre('validate', function validateLogin() {
  if (!this.passwordHash && !this.googleId) {
    this.invalidate('passwordHash', 'Для аккаунта нужен пароль или Google ID');
  }
});

export default mongoose.model('User', userSchema);
