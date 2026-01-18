import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// Create reusable transporter
const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: process.env.EMAIL_PORT || 587,
    secure: false, // true for 465, false for other ports
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
    }
});

/**
 * Send email
 */
export const sendEmail = async ({ to, subject, text, html }) => {
    try {
        // Skip if email credentials not configured
        if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
            console.log('Email service not configured. Skipping email to:', to);
            return { success: false, message: 'Email service not configured' };
        }

        const mailOptions = {
            from: `"Payroll System" <${process.env.EMAIL_USER}>`,
            to,
            subject,
            text,
            html
        };

        const info = await transporter.sendMail(mailOptions);
        console.log('Email sent:', info.messageId);
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('Send email error:', error);
        return { success: false, error: error.message };
    }
};

/**
 * Send welcome email to new employee
 */
export const sendWelcomeEmail = async (user, employee, tempPassword) => {
    const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h1 style="color: #007bff;">Welcome to Our Organization!</h1>
      <p>Dear ${employee.firstName} ${employee.lastName},</p>
      <p>We are excited to have you join our team! Your employee account has been created.</p>
      
      <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
        <h3>Your Login Credentials:</h3>
        <p><strong>Email:</strong> ${user.email}</p>
        <p><strong>Temporary Password:</strong> ${tempPassword}</p>
        <p><strong>Employee ID:</strong> ${employee.employeeId}</p>
      </div>
      
      <p style="color: #dc3545;"><strong>Important:</strong> Please change your password after your first login.</p>
      
      <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/login" 
         style="display: inline-block; padding: 12px 24px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px;">
        Login to Your Account
      </a>
      
      <p style="margin-top: 30px;">If you have any questions, please contact HR.</p>
      
      <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
      <p style="color: #999; font-size: 12px;">This is an automated message. Please do not reply to this email.</p>
    </div>
  `;

    return await sendEmail({
        to: user.email,
        subject: 'Welcome to Our Organization - Login Credentials',
        html
    });
};

/**
 * Send payslip email
 */
export const sendPayslipEmail = async (user, employee, payroll, pdfBuffer) => {
    const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #007bff;">Payslip for ${payroll.month}/${payroll.year}</h2>
      <p>Dear ${employee.firstName} ${employee.lastName},</p>
      <p>Your payslip for ${payroll.month}/${payroll.year} is ready.</p>
      
      <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
        <h3>Salary Summary:</h3>
        <p><strong>Gross Salary:</strong> ₹${payroll.grossSalary.toLocaleString()}</p>
        <p><strong>Total Deductions:</strong> ₹${payroll.totalDeductions.toLocaleString()}</p>
        <p><strong>Net Salary:</strong> ₹${payroll.netSalary.toLocaleString()}</p>
      </div>
      
      <p>Please find your detailed payslip attached to this email.</p>
      
      <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/payroll/${payroll._id}" 
         style="display: inline-block; padding: 12px 24px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px;">
        View Online
      </a>
      
      <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
      <p style="color: #999; font-size: 12px;">This is an automated message. Please do not reply to this email.</p>
    </div>
  `;

    return await sendEmail({
        to: user.email,
        subject: `Payslip - ${payroll.month}/${payroll.year}`,
        html,
        attachments: pdfBuffer ? [{
            filename: `Payslip_${payroll.month}_${payroll.year}.pdf`,
            content: pdfBuffer
        }] : []
    });
};

/**
 * Send leave approval/rejection email
 */
export const sendLeaveStatusEmail = async (user, employee, leave, status) => {
    const statusColor = status === 'Approved' ? '#28a745' : '#dc3545';
    const statusText = status === 'Approved' ? 'has been approved' : 'has been rejected';

    const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: ${statusColor};">Leave ${status}</h2>
      <p>Dear ${employee.firstName} ${employee.lastName},</p>
      <p>Your ${leave.leaveType} leave application ${statusText}.</p>
      
      <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
        <h3>Leave Details:</h3>
        <p><strong>Leave Type:</strong> ${leave.leaveType}</p>
        <p><strong>From:</strong> ${new Date(leave.startDate).toDateString()}</p>
        <p><strong>To:</strong> ${new Date(leave.endDate).toDateString()}</p>
        <p><strong>Days:</strong> ${leave.days}</p>
        ${status === 'Rejected' && leave.rejectedReason ? `<p><strong>Reason:</strong> ${leave.rejectedReason}</p>` : ''}
      </div>
      
      <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/leaves" 
         style="display: inline-block; padding: 12px 24px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px;">
        View Leave Details
      </a>
      
      <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
      <p style="color: #999; font-size: 12px;">This is an automated message. Please do not reply to this email.</p>
    </div>
  `;

    return await sendEmail({
        to: user.email,
        subject: `Leave ${status} - ${leave.leaveType}`,
        html
    });
};

/**
 * Send password reset email
 */
export const sendPasswordResetEmail = async (user, resetToken) => {
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password/${resetToken}`;

    const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #007bff;">Password Reset Request</h2>
      <p>You requested a password reset for your account.</p>
      <p>Click the button below to reset your password:</p>
      
      <a href="${resetUrl}" 
         style="display: inline-block; padding: 12px 24px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px;">
        Reset Password
      </a>
      
      <p style="margin-top: 20px;">This link will expire in 1 hour.</p>
      <p>If you didn't request this, please ignore this email.</p>
      
      <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
      <p style="color: #999; font-size: 12px;">This is an automated message. Please do not reply to this email.</p>
    </div>
  `;

    return await sendEmail({
        to: user.email,
        subject: 'Password Reset Request',
        html
    });
};

export default {
    sendEmail,
    sendWelcomeEmail,
    sendPayslipEmail,
    sendLeaveStatusEmail,
    sendPasswordResetEmail
};
