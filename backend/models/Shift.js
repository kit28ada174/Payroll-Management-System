import mongoose from 'mongoose';

const shiftSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true
    },
    type: {
        type: String,
        enum: ['Day', 'Night', 'Rotational', 'Flexible'],
        default: 'Day'
    },
    startTime: {
        hours: {
            type: Number,
            required: true,
            min: 0,
            max: 23
        },
        minutes: {
            type: Number,
            required: true,
            min: 0,
            max: 59
        }
    },
    endTime: {
        hours: {
            type: Number,
            required: true,
            min: 0,
            max: 23
        },
        minutes: {
            type: Number,
            required: true,
            min: 0,
            max: 59
        }
    },
    workHours: {
        type: Number,
        required: true,
        default: 8
    },
    allowedLateMinutes: {
        type: Number,
        default: 15
    },
    breakDuration: {
        type: Number, // in minutes
        default: 60
    },
    weeklyOffDays: [{
        type: Number, // 0 = Sunday, 1 = Monday, etc.
        min: 0,
        max: 6
    }],
    isActive: {
        type: Boolean,
        default: true
    },
    description: String,
    color: {
        type: String,
        default: '#007bff' // For calendar visualization
    }
}, {
    timestamps: true
});

// Virtual for formatted start time
shiftSchema.virtual('startTimeFormatted').get(function () {
    const hours = this.startTime.hours.toString().padStart(2, '0');
    const minutes = this.startTime.minutes.toString().padStart(2, '0');
    return `${hours}:${minutes}`;
});

// Virtual for formatted end time
shiftSchema.virtual('endTimeFormatted').get(function () {
    const hours = this.endTime.hours.toString().padStart(2, '0');
    const minutes = this.endTime.minutes.toString().padStart(2, '0');
    return `${hours}:${minutes}`;
});

// Method to check if a day is a working day
shiftSchema.methods.isWorkingDay = function (dayOfWeek) {
    return !this.weeklyOffDays.includes(dayOfWeek);
};

// Method to calculate total work minutes
shiftSchema.methods.getTotalWorkMinutes = function () {
    const startMinutes = this.startTime.hours * 60 + this.startTime.minutes;
    const endMinutes = this.endTime.hours * 60 + this.endTime.minutes;

    let totalMinutes = endMinutes - startMinutes;

    // Handle overnight shifts
    if (totalMinutes < 0) {
        totalMinutes += 24 * 60;
    }

    // Subtract break duration
    totalMinutes -= this.breakDuration;

    return totalMinutes;
};

const Shift = mongoose.model('Shift', shiftSchema);

export default Shift;
