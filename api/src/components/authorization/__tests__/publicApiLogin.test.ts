import axios from 'axios';
import type { AxiosResponse } from 'axios';

import * as authorizationController from 'authorization/controller';
import * as authorizationService from 'authorization/service';
import * as I from 'interface';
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
        const event = {
            body: { code: 'authorization-code' }
        } as I.APIRequest<I.AuthorizeRequestBody>;

        const result = await authorizationController.authorize(event);

        expect(result.statusCode).toBe(200);
        expect(result.body).toBe(JSON.stringify('octopus-token'));
        expect(mockAxiosGet).toHaveBeenCalledWith(
            'https://pub.orcid.test/v3.0/0000-0000-0000-0000/record',
            expect.objectContaining({
                headers: expect.objectContaining({
                    Authorization: 'Bearer orcid-token'
                })
            })
        );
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
    });
});
