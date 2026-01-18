import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

/**
 * Generate payslip PDF
 */
export const generatePayslipPDF = async (payroll, employee) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ margin: 50 });
            const fileName = `payslip_${employee.employeeId}_${payroll.month}_${payroll.year}.pdf`;
            const filePath = path.join(process.cwd(), 'temp', fileName);

            // Create temp directory if it doesn't exist
            if (!fs.existsSync(path.join(process.cwd(), 'temp'))) {
                fs.mkdirSync(path.join(process.cwd(), 'temp'));
            }

            const stream = fs.createWriteStream(filePath);
            doc.pipe(stream);

            // Header
            doc.fontSize(20).text('PAYSLIP', { align: 'center' });
            doc.moveDown();

            // Company Info
            doc.fontSize(12).text('ABC Corporation Pvt. Ltd.', { align: 'center' });
            doc.fontSize(10).text('123 Business Park, Tech City, India', { align: 'center' });
            doc.moveDown(2);

            // Employee Details
            doc.fontSize(14).text('Employee Details', { underline: true });
            doc.moveDown(0.5);
            doc.fontSize(10);
            doc.text(`Employee ID: ${employee.employeeId}`);
            doc.text(`Name: ${employee.firstName} ${employee.lastName}`);
            doc.text(`Department: ${employee.department}`);
            doc.text(`Designation: ${employee.designation}`);
            doc.moveDown();

            // Payroll Period
            const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            doc.text(`Pay Period: ${monthNames[payroll.month - 1]} ${payroll.year}`);
            doc.moveDown(2);

            // Salary Breakdown
            doc.fontSize(14).text('Salary Breakdown', { underline: true });
            doc.moveDown(0.5);

            // Earnings
            doc.fontSize(12).text('Earnings', { underline: true });
            doc.moveDown(0.3);
            doc.fontSize(10);

            const earnings = [
                ['Basic Salary', payroll.basicSalary],
                ['HRA', payroll.hra],
                ['Allowances', payroll.allowances],
                ['Bonus', payroll.bonus]
            ];

            earnings.forEach(([label, amount]) => {
                doc.text(label, 100, doc.y, { width: 200, continued: true });
                doc.text(`₹ ${amount.toLocaleString('en-IN')}`, { align: 'right' });
            });

            doc.moveDown();
            doc.fontSize(11).text('Gross Salary', 100, doc.y, { width: 200, continued: true });
            doc.text(`₹ ${payroll.grossSalary.toLocaleString('en-IN')}`, { align: 'right', underline: true });
            doc.moveDown(2);

            // Deductions
            doc.fontSize(12).text('Deductions', { underline: true });
            doc.moveDown(0.3);
            doc.fontSize(10);

            const deductions = [
                ['Provident Fund', payroll.providentFund],
                ['Professional Tax', payroll.professionalTax],
                ['Income Tax', payroll.incomeTax],
                ['Other Deductions', payroll.otherDeductions]
            ];

            deductions.forEach(([label, amount]) => {
                doc.text(label, 100, doc.y, { width: 200, continued: true });
                doc.text(`₹ ${amount.toLocaleString('en-IN')}`, { align: 'right' });
            });

            doc.moveDown();
            doc.fontSize(11).text('Total Deductions', 100, doc.y, { width: 200, continued: true });
            doc.text(`₹ ${payroll.totalDeductions.toLocaleString('en-IN')}`, { align: 'right', underline: true });
            doc.moveDown(2);

            // Net Salary
            doc.fontSize(14).fillColor('green').text('Net Salary', 100, doc.y, { width: 200, continued: true });
            doc.text(`₹ ${payroll.netSalary.toLocaleString('en-IN')}`, { align: 'right' });
            doc.fillColor('black');
            doc.moveDown(3);

            // Footer
            doc.fontSize(8).text('This is a computer-generated document. No signature is required.', { align: 'center' });

            doc.end();

            stream.on('finish', () => {
                resolve(filePath);
            });

            stream.on('error', (error) => {
                reject(error);
            });

        } catch (error) {
            reject(error);
        }
    });
};
