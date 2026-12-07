const http = require('node:http');

let nextSuffix = 1;

const respond = (response, status, data) => {
    response.writeHead(status, { 'content-type': 'application/vnd.api+json' });
    response.end(JSON.stringify(data));
};

const server = http.createServer(async (request, response) => {
    try {
        const requestUrl = new URL(request.url, 'http://localhost');

        if (request.method === 'GET' && requestUrl.pathname === '/health') {
            response.writeHead(200);
            response.end('ok');
            return;
        }

        if (request.method !== 'POST' && request.method !== 'PUT') {
            respond(response, 404, { errors: [{ status: '404', title: 'Not found' }] });
            return;
        }

        const chunks = [];
        for await (const chunk of request) {
            chunks.push(chunk);
        }
        const body = JSON.parse(Buffer.concat(chunks).toString());
        const attributes = body.data.attributes;
        const pathDoi = requestUrl.pathname.startsWith('/dois/')
            ? decodeURIComponent(requestUrl.pathname.slice('/dois/'.length))
            : undefined;
        const doi =
            attributes.doi ||
            pathDoi ||
            `${attributes.prefix}/${String(nextSuffix++).padStart(6, '0')}`;
        const [prefix, suffix] = doi.split('/', 2);

        respond(response, request.method === 'POST' ? 201 : 200, {
            data: {
                id: doi,
                type: 'dois',
                attributes: {
                    doi,
                    prefix,
                    suffix
                }
            }
        });
    } catch (error) {
        console.error(error);
        respond(response, 500, { errors: [{ status: '500', title: 'Mock DataCite request failed' }] });
    }
});

server.listen(8080, '0.0.0.0');
