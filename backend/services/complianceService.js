import StatutoryCompliance from '../models/StatutoryCompliance.js';

export const calculateCompliance = async (employeeId, month, year, salaryDetails) => {
    // Try to find existing compliance record first
    let compliance = await StatutoryCompliance.findOne({
        employee: employeeId,
        month,
        year
    });

    // If not found, calculate it on the fly (but don't save per se, or maybe we should?)
    // For payroll generation, we usually expect compliance to be pre-calculated or calculated now.
    if (!compliance) {
        // Logic to calculate if not exists
        // using the schema methods we defined in the model
        const dummyCompliance = new StatutoryCompliance({
            employee: employeeId,
            month,
            year,
            basicSalary: salaryDetails.basicSalary,
            grossSalary: salaryDetails.grossSalary,
            pfEnabled: true, // Defaulting to true, should fetch from employee settings ideally
            esiEnabled: salaryDetails.grossSalary <= 21000,
            tdsEnabled: true
        });

        // Trigger pre-save hooks logic (manually or by saving)
        // To avoid saving if just previewing, we can mimic the logic or just save it.
        // Let's go with creating a new record for consistency
        await dummyCompliance.save();
        compliance = dummyCompliance;
    }

    return {
        pf: compliance.employeePF,
        esi: compliance.employeeESI,
        pt: compliance.professionalTax,
        tds: compliance.tdsAmount,
        employerPF: compliance.employerPF,
        employerESI: compliance.employerESI
    };
};
