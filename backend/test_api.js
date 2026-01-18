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
            console.log('Token acquired. Fetching users...');
            const token = loginRes.body.token;

            const usersOptions = {
                hostname: 'localhost',
                port: 5001,
                path: '/api/users',
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            };

            const usersRes = await makeRequest(usersOptions);
            console.log('Get Users Status:', usersRes.status);
            if (Array.isArray(usersRes.body)) {
                console.log('Users Count:', usersRes.body.length);
                if (usersRes.body.length > 0) {
                    console.log('First User:', usersRes.body[0]);
                } else {
                    console.log('Users array is EMPTY.');
                }
            } else {
                console.log('Response is NOT an array:', usersRes.body);
            }
        } else {
            console.log('Login Failed:', loginRes.body);
        }
    } catch (e) {
        console.error('Error:', e.message);
    }
};

run();
