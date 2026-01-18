import http from 'http';

const postData = JSON.stringify({
    email: 'super@payroll.com',
    password: 'Super@123'
});

const loginOptions = {
    hostname: 'localhost',
    port: 5001,
    path: '/api/auth/login',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': postData.length
    }
};

const makeRequest = (options, data) => {
    return new Promise((resolve, reject) => {
        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', (chunk) => body += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(body);
                    resolve({ status: res.statusCode, body: parsed });
                } catch (e) {
                    console.log('JSON Parse Error. Raw Body:', body);
                    resolve({ status: res.statusCode, body: body, parseError: true });
                }
            });
        });
        req.on('error', (e) => reject(e));
        if (data) req.write(data);
        req.end();
    });
};

const run = async () => {
    try {
        console.log('Logging in...');
        const loginRes = await makeRequest(loginOptions, postData);
        console.log('Login Status:', loginRes.status);

        if (loginRes.body.token) {
            console.log('Token acquired. Fetching payrolls...');
            const token = loginRes.body.token;

            const payrollOptions = {
                hostname: 'localhost',
                port: 5001,
                path: '/api/payroll',
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            };

            const listRes = await makeRequest(payrollOptions);
            console.log('Get Payroll Status:', listRes.status);
            if (listRes.body.payrolls) {
                console.log('Payroll Count:', listRes.body.payrolls.length);
            } else {
                console.log('Body:', listRes.body);
            }

        } else {
            console.log('Login Failed:', loginRes.body);
        }
    } catch (e) {
        console.error('Error:', e.message);
    }
};

run();
