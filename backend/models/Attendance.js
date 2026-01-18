import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema({
    employee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee',
        required: true
    },
    date: {
        type: Date,
        required: true
    },
    clockIn: {
        time: Date,
        location: {
            latitude: Number,
            longitude: Number,
            address: String
        },
        photo: String // Optional selfie for attendance
    },
    clockOut: {
        time: Date,
        location: {
            latitude: Number,
            longitude: Number,
            address: String
        }
    },
    shift: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Shift'
    },
    status: {
        type: String,
        enum: ['Present', 'Absent', 'Half Day', 'Late', 'On Leave', 'Holiday', 'Week Off'],
        default: 'Present'
    },
    workHours: {
        type: Number, // in hours
        default: 0
    },
    overtimeHours: {
        type: Number,
        default: 0
    },
    lateBy: {
        type: Number, // in minutes
        default: 0
    },
    earlyLeaveBy: {
        type: Number, // in minutes
        default: 0
    },
    notes: String,
    regularizedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    regularizedAt: Date,
    regularizationReason: String
}, {
    timestamps: true
});

// Compound index for efficient queries
attendanceSchema.index({ employee: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1 });
attendanceSchema.index({ status: 1 });

// Virtual for total hours
attendanceSchema.virtual('totalHours').get(function () {
    if (this.clockIn?.time && this.clockOut?.time) {
        return (this.clockOut.time - this.clockIn.time) / (1000 * 60 * 60); // Convert to hours
    }
    return 0;
});

// Method to calculate work hours and overtime
attendanceSchema.methods.calculateHours = async function () {
    if (!this.clockIn?.time || !this.clockOut?.time) {
        return;
    }

    const totalMinutes = (this.clockOut.time - this.clockIn.time) / (1000 * 60);
    const totalHours = totalMinutes / 60;

    // Get shift details if assigned
    if (this.shift) {
        await this.populate('shift');
        const shiftHours = this.shift.workHours || 8;

        if (totalHours > shiftHours) {
            this.workHours = shiftHours;
            this.overtimeHours = totalHours - shiftHours;
        } else {
            this.workHours = totalHours;
            this.overtimeHours = 0;
        }

        // Check if late
        const clockInTime = this.clockIn.time.getHours() * 60 + this.clockIn.time.getMinutes();
        const shiftStartTime = this.shift.startTime.hours * 60 + this.shift.startTime.minutes;
        const allowedLateMinutes = this.shift.allowedLateMinutes || 0;

        if (clockInTime > shiftStartTime + allowedLateMinutes) {
            this.lateBy = clockInTime - shiftStartTime;
            this.status = 'Late';
        }
    } else {
        // Default 8-hour workday
        if (totalHours > 8) {
            this.workHours = 8;
            this.overtimeHours = totalHours - 8;
        } else {
            this.workHours = totalHours;
            this.overtimeHours = 0;
        }
    }

    // Check for half day
    if (this.workHours < 4) {
        this.status = 'Half Day';
    }
};

// Pre-save hook to calculate hours
attendanceSchema.pre('save', async function (next) {
    if (this.isModified('clockOut') || this.isModified('clockIn')) {
        await this.calculateHours();
    }
    next();
});

const Attendance = mongoose.model('Attendance', attendanceSchema);

export default Attendance;
