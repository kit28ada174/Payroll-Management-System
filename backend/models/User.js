import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true,
        minlength: 6
    },
    role: {
        type: String,
        enum: ['SuperAdmin', 'Admin', 'HR', 'Employee'],
        default: 'Employee'
    },
    isActive: {
        type: Boolean,
        default: true
    },
    securityQuestion: {
        type: String,
        required: false // Optional for existing users, but frontend will enforce for new
    },
    securityAnswer: {
        type: String,
        select: false // Don't return by default
    }
}, {
    timestamps: true
});

// Hash password and security answer before saving
userSchema.pre('save', async function (next) {
    if (this.isModified('password')) {
        this.password = await bcrypt.hash(this.password, 12);
    }

    if (this.isModified('securityAnswer') && this.securityAnswer) {
        this.securityAnswer = await bcrypt.hash(this.securityAnswer, 12);
    }

    next();
});

// Method to compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

// Method to compare security answer
userSchema.methods.compareSecurityAnswer = async function (candidateAnswer) {
    if (!this.securityAnswer) return false;
    return await bcrypt.compare(candidateAnswer, this.securityAnswer);
};

export default mongoose.model('User', userSchema);
