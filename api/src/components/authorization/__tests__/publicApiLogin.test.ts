import axios from 'axios';
import type { AxiosResponse } from 'axios';
import type { APIGatewayProxyEvent, Context } from 'aws-lambda';

import * as authorizationRoutes from 'authorization/routes';
import * as authorizationService from 'authorization/service';
import * as userService from 'user/service';

jest.mock('axios');
jest.mock('authorization/service', () => ({
    createJWT: jest.fn(),
    revokeOrcidAccess: jest.fn()
}));
jest.mock('user/service', () => ({
    getByOrcid: jest.fn(),
    upsertUser: jest.fn()
}));

const mockAxiosGet = jest.spyOn(axios, 'get');
const mockAxiosPost = jest.spyOn(axios, 'post');

const apiResponse = <T>(data: T): AxiosResponse<T> =>
    ({
        config: { headers: {} },
        data,
        headers: {},
        status: 200,
        statusText: 'OK'
    } as AxiosResponse<T>);

describe('Public API login', () => {
    beforeEach(() => {
        process.env.AUTHORISATION_CALLBACK_URL = 'https://octopus.test/login';
        process.env.ORCID_AUTH_URL = 'https://orcid.test/oauth';
        process.env.ORCID_ID = 'public-client';
        process.env.ORCID_SECRET = 'public-client-secret';
        process.env.ORCID_PUBLIC_API_URL = 'https://pub.orcid.test/v3.0';

        jest.clearAllMocks();

        mockAxiosPost.mockResolvedValue(
            apiResponse({
                access_token: 'orcid-token',
                orcid: '0000-0000-0000-0000'
            })
        );
        mockAxiosGet.mockResolvedValue(
            apiResponse({
                person: {},
                'activities-summary': {}
            })
        );
        jest.mocked(authorizationService.revokeOrcidAccess).mockResolvedValue(apiResponse({}));
        jest.mocked(authorizationService.createJWT).mockReturnValue('octopus-token');
        jest.mocked(userService.getByOrcid).mockResolvedValue(null);
        jest.mocked(userService.upsertUser).mockResolvedValue({
            createdAt: new Date(),
            defaultTopicId: null,
            email: null,
            firstName: '',
            id: 'user-id',
            lastName: null,
            locked: false,
            orcid: '0000-0000-0000-0000',
            role: 'USER'
        });
    });

    it('issues a login token when the public record has no visible names or activities', async () => {
        const event: APIGatewayProxyEvent = {
            body: JSON.stringify({ code: 'authorization-code' }),
            headers: { 'Content-Type': 'application/json' },
            multiValueHeaders: {},
            httpMethod: 'POST',
            isBase64Encoded: false,
            path: '/v1/authorization',
            pathParameters: null,
            queryStringParameters: null,
            multiValueQueryStringParameters: null,
            stageVariables: null,
            requestContext: {
                accountId: '123456789012',
                apiId: 'local',
                authorizer: null,
                protocol: 'HTTP/1.1',
                httpMethod: 'POST',
                identity: {
                    accessKey: null,
                    accountId: null,
                    apiKey: null,
                    apiKeyId: null,
                    caller: null,
                    clientCert: null,
                    cognitoAuthenticationProvider: null,
                    cognitoAuthenticationType: null,
                    cognitoIdentityId: null,
                    cognitoIdentityPoolId: null,
                    principalOrgId: null,
                    sourceIp: '127.0.0.1',
                    user: null,
                    userAgent: 'test',
                    userArn: null
                },
                path: '/int/v1/authorization',
                stage: 'int',
                requestId: 'local-request',
                requestTime: '10/Dec/2026:00:00:00 +0000',
                requestTimeEpoch: 0,
                resourceId: 'local-resource',
                resourcePath: '/v1/authorization'
            },
            resource: '/v1/authorization'
        };
        const context: Context = {
            callbackWaitsForEmptyEventLoop: true,
            functionName: 'authorization',
            functionVersion: '$LATEST',
            invokedFunctionArn: 'arn:aws:lambda:eu-west-1:123456789012:function:authorization',
            memoryLimitInMB: '128',
            awsRequestId: 'local-request',
            logGroupName: '/aws/lambda/authorization',
            logStreamName: 'local-test',
            getRemainingTimeInMillis: () => 30000,
            done: () => undefined,
            fail: () => undefined,
            succeed: () => undefined
        };

        // Middy's handler type reflects the parsed body, while API Gateway sends JSON as a string.
        const result = await authorizationRoutes.authorize(
            event as unknown as Parameters<typeof authorizationRoutes.authorize>[0],
            context
        );

        if (!result) {
            throw new Error('Authorization handler returned no response');
        }

        expect(result.statusCode).toBe(200);
        expect(result.body).toBe(JSON.stringify('octopus-token'));
        expect(mockAxiosPost).toHaveBeenCalledWith(
            'https://orcid.test/oauth/token',
            'client_id=public-client&client_secret=public-client-secret&grant_type=authorization_code&code=authorization-code&redirect_uri=https://octopus.test/login'
        );
        expect(mockAxiosGet).toHaveBeenCalledWith(
            'https://pub.orcid.test/v3.0/0000-0000-0000-0000/record',
            expect.objectContaining({
                headers: expect.objectContaining({
                    Authorization: 'Bearer orcid-token'
                })
            })
        );
        expect(authorizationService.revokeOrcidAccess).toHaveBeenCalledWith('0000-0000-0000-0000');
        expect(userService.upsertUser).toHaveBeenCalledWith(
            '0000-0000-0000-0000',
            expect.objectContaining({
                education: [],
                employment: [],
                firstName: '',
                lastName: '',
                works: []
            })
        );
        expect(authorizationService.createJWT).toHaveBeenCalledWith(
            expect.objectContaining({
                id: 'user-id',
                orcid: '0000-0000-0000-0000'
            })
        );
    });
});
