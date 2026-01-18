import mongoose from 'mongoose';

const leaveBalanceSchema = new mongoose.Schema({
    employee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee',
        required: true
    },
    year: {
        type: Number,
        required: true
    },
    casual: {
        total: { type: Number, default: 12 },
        used: { type: Number, default: 0 },
        available: { type: Number, default: 12 }
    },
    sick: {
        total: { type: Number, default: 12 },
        used: { type: Number, default: 0 },
        available: { type: Number, default: 12 }
    },
    earned: {
        total: { type: Number, default: 15 },
        used: { type: Number, default: 0 },
        available: { type: Number, default: 15 }
    },
    maternity: {
        total: { type: Number, default: 180 }, // 6 months
        used: { type: Number, default: 0 },
        available: { type: Number, default: 180 }
    },
    paternity: {
        total: { type: Number, default: 15 },
        used: { type: Number, default: 0 },
        available: { type: Number, default: 15 }
    },
    compensatory: {
        total: { type: Number, default: 0 },
        used: { type: Number, default: 0 },
        available: { type: Number, default: 0 }
    },
    carryForward: {
        casual: { type: Number, default: 0 },
        earned: { type: Number, default: 0 }
    },
    lastUpdated: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Compound unique index
leaveBalanceSchema.index({ employee: 1, year: 1 }, { unique: true });

// Method to deduct leave
leaveBalanceSchema.methods.deductLeave = function (leaveType, days) {
    const type = leaveType.toLowerCase();

    if (this[type]) {
        this[type].used += days;
        this[type].available = this[type].total - this[type].used;
        this.lastUpdated = new Date();
    }
};

// Method to add leave (for compensatory off)
leaveBalanceSchema.methods.addLeave = function (leaveType, days) {
    const type = leaveType.toLowerCase();

    if (this[type]) {
        this[type].total += days;
        this[type].available = this[type].total - this[type].used;
        this.lastUpdated = new Date();
    }
};

// Method to check if sufficient balance
leaveBalanceSchema.methods.hasSufficientBalance = function (leaveType, days) {
    const type = leaveType.toLowerCase();
    return this[type] && this[type].available >= days;
};

// Method to carry forward leaves
leaveBalanceSchema.methods.carryForwardLeaves = function (casualDays, earnedDays) {
    this.carryForward.casual = casualDays;
    this.carryForward.earned = earnedDays;

    this.casual.total += casualDays;
    this.casual.available += casualDays;

    this.earned.total += earnedDays;
    this.earned.available += earnedDays;

    this.lastUpdated = new Date();
};

const LeaveBalance = mongoose.model('LeaveBalance', leaveBalanceSchema);

export default LeaveBalance;
