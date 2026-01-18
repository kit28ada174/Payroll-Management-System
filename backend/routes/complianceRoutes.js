import express from 'express';
const router = express.Router();
import StatutoryCompliance from '../models/StatutoryCompliance.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

// @route   POST /api/compliance/calculate
// @desc    Calculate statutory compliance for employee
// @access  Private (Admin/HR)
router.post('/calculate', protect, authorize('Admin', 'HR'), async (req, res) => {
    try {
        const { employee, month, year, basicSalary, grossSalary, pfEnabled, esiEnabled, tdsEnabled } = req.body;

        // Check if compliance already exists
        let compliance = await StatutoryCompliance.findOne({ employee, month, year });

        if (compliance) {
            // Update existing
            compliance.basicSalary = basicSalary;
            compliance.grossSalary = grossSalary;
            compliance.pfEnabled = pfEnabled;
            compliance.esiEnabled = esiEnabled;
            compliance.tdsEnabled = tdsEnabled;
            await compliance.save();
        } else {
            // Create new
            compliance = await StatutoryCompliance.create({
                employee,
                month,
                year,
                basicSalary,
                grossSalary,
                pfEnabled,
                esiEnabled,
                tdsEnabled
            });
        }

        await compliance.populate('employee', 'firstName lastName employeeId');

        res.json({
            success: true,
            compliance
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   GET /api/compliance/employee/:id
// @desc    Get employee compliance records
// @access  Private
router.get('/employee/:id', protect, async (req, res) => {
    try {
        const { year } = req.query;
        const query = { employee: req.params.id };
        if (year) query.year = parseInt(year);

        const compliance = await StatutoryCompliance.find(query)
            .sort({ year: -1, month: -1 })
            .limit(12);

        res.json({
            success: true,
            compliance
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   GET /api/compliance/pf-report
// @desc    Get PF report for a month
// @access  Private (Admin/HR)
router.get('/pf-report', protect, authorize('Admin', 'HR'), async (req, res) => {
    try {
        const { month, year } = req.query;

        if (!month || !year) {
            return res.status(400).json({
                success: false,
                message: 'Month and year are required'
            });
        }

        const report = await StatutoryCompliance.getPFReport(parseInt(month), parseInt(year));

        const summary = {
            totalEmployees: report.length,
            totalEmployeePF: report.reduce((sum, r) => sum + r.employeePF, 0),
            totalEmployerPF: report.reduce((sum, r) => sum + r.employerPF, 0),
            totalPF: 0
        };
        summary.totalPF = summary.totalEmployeePF + summary.totalEmployerPF;

        res.json({
            success: true,
            report,
            summary
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   GET /api/compliance/esi-report
// @desc    Get ESI report for a month
// @access  Private (Admin/HR)
router.get('/esi-report', protect, authorize('Admin', 'HR'), async (req, res) => {
    try {
        const { month, year } = req.query;

        if (!month || !year) {
            return res.status(400).json({
                success: false,
                message: 'Month and year are required'
            });
        }

        const report = await StatutoryCompliance.getESIReport(parseInt(month), parseInt(year));

        const summary = {
            totalEmployees: report.length,
            totalEmployeeESI: report.reduce((sum, r) => sum + r.employeeESI, 0),
            totalEmployerESI: report.reduce((sum, r) => sum + r.employerESI, 0),
            totalESI: 0
        };
        summary.totalESI = summary.totalEmployeeESI + summary.totalEmployerESI;

        res.json({
            success: true,
            report,
            summary
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   GET /api/compliance/tds-report
// @desc    Get TDS report for a month
// @access  Private (Admin/HR)
router.get('/tds-report', protect, authorize('Admin', 'HR'), async (req, res) => {
    try {
        const { month, year } = req.query;

        if (!month || !year) {
            return res.status(400).json({
                success: false,
                message: 'Month and year are required'
            });
        }

        const report = await StatutoryCompliance.getTDSReport(parseInt(month), parseInt(year));

        const summary = {
            totalEmployees: report.length,
            totalTDS: report.reduce((sum, r) => sum + r.tdsAmount, 0),
            totalTaxableIncome: report.reduce((sum, r) => sum + r.taxableIncome, 0)
        };

        res.json({
            success: true,
            report,
            summary
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// @route   GET /api/compliance/pt-report
// @desc    Get Professional Tax report
// @access  Private (Admin/HR)
router.get('/pt-report', protect, authorize('Admin', 'HR'), async (req, res) => {
    try {
        const { month, year } = req.query;

        if (!month || !year) {
            return res.status(400).json({
                success: false,
                message: 'Month and year are required'
            });
        }

        const report = await StatutoryCompliance.getComplianceReport(parseInt(month), parseInt(year));

        const summary = {
            totalEmployees: report.length,
            totalPT: report.reduce((sum, r) => sum + r.professionalTax, 0)
        };

        res.json({
            success: true,
            report,
            summary
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

export default router;
