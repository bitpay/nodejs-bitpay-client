import { DefaultBodyType, PathParams, http } from 'msw';
import { setupServer } from 'msw/node';
import { Client, Facade } from '../src';
import { BitPayClient } from '../src/Client/BitPayClient';
import {
  Bill,
  BillInterface,
  Invoice,
  Payout,
  PayoutGroupInterface,
  PayoutRecipient,
  PayoutRecipients,
  RateInterface,
  Rates
} from '../src/Model';
import { Item } from '../src/Model/Bill/Item';
import { Buyer } from '../src/Model/Invoice/Buyer';
import { InvoiceBuyerProvidedInfo } from '../src/Model/Invoice/InvoiceBuyerProvidedInfo';
import { Refund } from '../src/Model/Invoice/Refund';
import { PrivateKey } from '../src/PrivateKey';
import { TokenContainer } from '../src/TokenContainer';
import { GuidGenerator } from '../src/util/GuidGenerator';
import * as cancelInvoiceSuccessResponseMock from './json/cancelInvoiceSuccessResponse.json';
import * as cancelPayoutGroupResponseMock from './json/cancelPayoutGroupResponse.json';
import * as cancelPayoutResponseMock from './json/cancelPayoutResponse.json';
import * as cancelRefundResponseMock from './json/cancelRefundResponse.json';
import * as createBillRequestMock from './json/createBillRequest.json';
import * as createBillResponseMock from './json/createBillResponse.json';
import * as createInvoiceRequestMock from './json/createInvoiceRequest.json';
import * as createInvoiceResponseMcok from './json/createInvoiceResponse.json';
import * as createPayoutGroupRequestMock from './json/createPayoutGroupRequest.json';
import * as createPayoutGroupResponseMock from './json/createPayoutGroupResponse.json';
import * as createPayoutRequestMock from './json/createPayoutRequest.json';
import * as createPayoutResponseMock from './json/createPayoutResponse.json';
import * as createRefundResponseMock from './json/createRefundResponse.json';
import * as deletePayoutRecipientResponseMock from './json/deletePayoutRecipientResponse.json';
import * as deliverBillRequestMock from './json/deliverBillRequest.json';
import * as deliverBillResponseMock from './json/deliverBillResponse.json';
import * as errorResponse from './json/errorResponse.json';
import * as getBillsResponseMock from './json/getBillsResponse.json';
import * as getCurrenciesResponseMock from './json/getCurrenciesResponse.json';
import * as getInvoiceEventTokenMock from './json/getInvoiceEventToken.json';
import * as getInvoiceResponseMock from './json/getInvoiceResponse.json';
import * as getInvoicesResponseMock from './json/getInvoicesResponse.json';
import * as getLedgerEntriesResponseMock from './json/getLedgerEntriesResponse.json';
import * as getLedgersResponseMock from './json/getLedgersResponse.json';
import * as getPayoutRecipientResponseMock from './json/getPayoutRecipientResponse.json';
import * as getPayoutRecipientsResponseMock from './json/getPayoutRecipientsResponse.json';
import * as getPayoutResponseMock from './json/getPayoutResponse.json';
import * as getPayoutsResponseMock from './json/getPayoutsResponse.json';
import * as getRateResponseMock from './json/getRateResponse.json';
import * as getRatesResponseMock from './json/getRatesResponse.json';
import * as getSettlementReconciliationReportResponseMock from './json/getSettlementReconciliationReportResponse.json';
import * as getSettlementResponseMock from './json/getSettlementResponse.json';
import * as getSettlementsResponseMock from './json/getSettlementsResponse.json';
import * as getSupportedWalletsMock from './json/getSupportedWallets.json';
import * as invalidSignature from './json/invalidSignature.json';
import * as invoiceWebhookResponseMock from './json/invoiceWebhookResponse.json';
import * as payInvoiceRequestMock from './json/payInvoiceRequest.json';
import * as payInvoiceResponseMock from './json/payInvoiceResponse.json';
import * as sendPayoutNotificationRequestMock from './json/sendPayoutNotificationRequest.json';
import * as sendPayoutNotificationResponseMock from './json/sendPayoutNotificationResponse.json';
import * as sendRefundNotificationResponseMock from './json/sendRefundNotificationResponse.json';
import * as submitPayoutRecipientsRequestMock from './json/submitPayoutRecipientsRequest.json';
import * as submitPayoutRecipientsResponseMock from './json/submitPayoutRecipientsResponse.json';
import * as updateBillRequestMock from './json/updateBillRequest.json';
import * as updateBillResponseMock from './json/updateBillResponse.json';
import * as updatePayoutRecipientResponseMock from './json/updatePayoutRecipientResponse.json';
import * as updateRefundRequestMock from './json/updateRefundRequest.json';
import * as updateRefundResponseMock from './json/updateRefundResponse.json';

import { isEqual } from 'lodash';
import { HttpRequestResolverExtras, ResponseResolverInfo } from 'msw';
import BitPayApiException from '../src/Exceptions/BitPayApiException';
import * as BitPaySDK from '../src/index';
import { billInterfaceSchema } from '../src/Model/Bill/Bill.zod';
import { currencyInterfaceSchema } from '../src/Model/Currency/Currency.zod';
import { invoiceSchema } from '../src/Model/Invoice/Invoice.zod';
import { refundInterfaceSchema } from '../src/Model/Invoice/Refund.zod';
import { ledgerInterfaceSchema } from '../src/Model/Ledger/Ledger.zod';
import { ledgerEntryInterfaceSchema } from '../src/Model/Ledger/LedgerEntry.zod';
import { payoutInterfaceSchema } from '../src/Model/Payout/Payout.zod';
import { payoutGroupInterfaceSchema } from '../src/Model/Payout/PayoutGroup.zod';
import { payoutGroupFailedInterfaceSchema } from '../src/Model/Payout/PayoutGroupFailed.zod';
import { payoutRecipientInterfaceSchema } from '../src/Model/Payout/PayoutRecipient.zod';
import { rateInterfaceSchema } from '../src/Model/Rates/Rate.zod';
import { settlementInterfaceSchema } from '../src/Model/Settlement/Settlement.zod';
import { walletInterfaceSchema } from '../src/Model/Wallet/Wallet.zod';

let client: Client;
let oneMonthAgo;
let tomorrow;

const keyUtils = new BitPaySDK.KeyUtils();
const host = 'http://localhost';
const server = setupServer();
const merchantToken = 'someMerchantToken';
const payoutToken = 'somePayoutToken';
const exampleUuid = 'ee26b5e0-9185-493e-bc12-e846d5fcf07c';

function validateSignatureRequest(req: Request) {
  if (req.headers.get('x-identity') !== 'someIdentity') {
    throw new Error('Wrong identity');
  }

  if (!req.headers.has('x-signature')) {
    throw new Error('Missing signature');
  }
}

describe('BitPaySDK.Client', () => {
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  beforeAll(() => {
    server.listen();

    const hexPrivate = '2f72ed3291b536aa43d750829875f5a742a0f1095b8ad529944cbc0bd498693f';
    const ecKey = keyUtils.load_keypair(hexPrivate);
    const bpc = new BitPayClient(host + '/', ecKey, 'someIdentity');
    const tokenContainer = new TokenContainer();
    tokenContainer.addMerchant(merchantToken);
    tokenContainer.addPayout(payoutToken);

    const guidGenerator = new GuidGenerator();
    jest.spyOn(GuidGenerator.prototype, 'execute').mockImplementation(() => {
      return exampleUuid;
    });

    client = new Client(null, null, tokenContainer, null, undefined, undefined, bpc, guidGenerator);
    oneMonthAgo = new Date();
    oneMonthAgo.setDate(oneMonthAgo.getDate() - 30);

    tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
  });

  function validateRequest(jsonRequest: object, requestExpectedBody: object) {
    if (!isEqual(requestExpectedBody, jsonRequest)) {
      throw new Error('Incorrect request body.');
    }
  }

  function getParameterFromUrl(url: string, parameter: string) {
    const urlParams = new URLSearchParams(new URL(url).search);
    return urlParams.get(parameter);
  }

  function validateMerchantTokenInUrl(req: Request) {
    const token = getParameterFromUrl(req.url, 'token');
    if (token !== merchantToken) {
      throw new Error('Missing/wrong token');
    }
  }

  function validatePayoutTokenInUrl(req: Request) {
    const token = getParameterFromUrl(req.url, 'token');

    if (token !== payoutToken) {
      throw new Error('Missing/wrong token');
    }
  }

  function validateMerchantTokenInFormData(json: { token?: string }) {
    const token = json.token;
    if (token !== merchantToken) {
      throw new Error('Missing/wrong token');
    }
  }

  function validatResourceTokenInFormData(resourceToken: string, json: { token?: string }) {
    const token = json.token;
    if (token !== resourceToken) {
      throw new Error('Missing/wrong token');
    }
  }

  function validatePayoutTokenInFormData(json: { token?: string }) {
    const token = json.token;
    if (token !== payoutToken) {
      throw new Error('Missing/wrong token');
    }
  }

  describe('Private key quotes', () => {
    it('should remove every double quote from a private key value', () => {
      const privateKey = new PrivateKey('"9ee267c293e74c12bf4035746834ad4f5690d546d7d10e15c92fc83043552186"');
      expect(privateKey.getValue()).toBe('9ee267c293e74c12bf4035746834ad4f5690d546d7d10e15c92fc83043552186');
    });

    it('should load the same key from a config file when the private key has quotes', async () => {
      const identityOf = (client: Client) => (client as any)['bitPayClient']['identity'];
      const quoted = Client.createClientByConfig(__dirname + '/BitPayUnitQuotedKey.config.json');
      const plain = Client.createClientByConfig(__dirname + '/BitPayUnit.config.json');

      expect(identityOf(quoted)).toBe(identityOf(plain));
    });
  });

  describe('Signature headers', () => {
    it.each(['get', 'post'] as const)('should not sign an unsigned %s after a signed request', async (method) => {
      const requests: Request[] = [];
      server.use(
        http.all(host + '/signature-test', ({ request }) => {
          requests.push(request);
          return new Response(JSON.stringify({ data: {} }));
        })
      );
      const ecKey = keyUtils.load_keypair('2f72ed3291b536aa43d750829875f5a742a0f1095b8ad529944cbc0bd498693f');
      const bitPayClient = new BitPayClient(host + '/', ecKey, 'someIdentity');

      await bitPayClient.get('signature-test', null, true);
      await bitPayClient[method]('signature-test', null, false);

      expect(requests).toHaveLength(2);
      validateSignatureRequest(requests[0]);
      expect(requests[1].headers.has('x-signature')).toBe(false);
      expect(requests[1].headers.has('x-identity')).toBe(false);
    });
  });

  describe('Init application', () => {
    it('should create POS client', async () => {
      const posTokenValue = 'posToken';
      const client = Client.createPosClient(posTokenValue);

      expect(client.getToken(Facade.Pos)).toBe(posTokenValue);
    });

    it('should create POS client with x-bitpay-platform-info header', async () => {
      const posTokenValue = 'posToken';
      const client = Client.createPosClient(posTokenValue, undefined, 'MyPlatform_v1.0.0');

      expect(client.getToken(Facade.Pos)).toBe(posTokenValue);
    });

    it('should create client by private key', async () => {
      const tokenContainer = new TokenContainer();
      const token = 'anotherMerchantToken';
      tokenContainer.addMerchant(token);

      const client = Client.createClientByPrivateKey(
        '9ee267c293e74c12bf4035746834ad4f5690d546d7d10e15c92fc83043552186',
        tokenContainer
      );

      expect(client.getToken(Facade.Merchant)).toBe(token);
    });

    it('should create client by private key with x-bitpay-platform-info header', async () => {
      const tokenContainer = new TokenContainer();
      const token = 'anotherMerchantToken';
      tokenContainer.addMerchant(token);

      const client = Client.createClientByPrivateKey(
        '9ee267c293e74c12bf4035746834ad4f5690d546d7d10e15c92fc83043552186',
        tokenContainer,
        undefined,
        'MyPlatform_v1.0.0'
      );

      expect(client.getToken(Facade.Merchant)).toBe(token);
    });

    it('should create client by config file', async () => {
      const client = Client.createClientByConfig(__dirname + '/BitPayUnit.config.json');
      expect(client.getToken(Facade.Pos)).toBe('somePosToken');
    });

    it('should create client by config file with x-bitpay-platform-info header', async () => {
      const client = Client.createClientByConfig(__dirname + '/BitPayUnit.config.json', 'MyPlatform_v1.0.0');
      expect(client.getToken(Facade.Pos)).toBe('somePosToken');
    });
  });

  describe('Exceptions', () => {
    const hexPrivate = '2f72ed3291b536aa43d750829875f5a742a0f1095b8ad529944cbc0bd498693g';
    const ecKey = keyUtils.load_keypair(hexPrivate);
    const tokenContainer = new TokenContainer();
    tokenContainer.addMerchant(merchantToken);
    tokenContainer.addPayout(payoutToken);

    const client = new Client(
      null,
      null,
      tokenContainer,
      null,
      undefined,
      undefined,
      new BitPayClient(host + '/', ecKey, 'someIdentity')
    );

    it('should throws BitPayException for invalid signature', async () => {
      server.use(
        http.get(
          host + '/invoices/1234',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            validateSignatureRequest(responseResolver.request);
            validateMerchantTokenInUrl(responseResolver.request);

            return new Response(JSON.stringify(invalidSignature));
          }
        )
      );

      await expect(client.getInvoice('1234')).rejects.toBeInstanceOf(BitPayApiException);
      await expect(client.getInvoice('1234')).rejects.toEqual({
        code: '000000',
        message: 'Invalid signature',
        name: 'BITPAY-EXCEPTION'
      });
    });
    it('should throws BitPayException for error response', async () => {
      server.use(
        http.post(host + '/payouts', async () => {
          return new Response(JSON.stringify(errorResponse));
        })
      );

      const payout: Payout = new Payout(10.0, 'USD', 'USD');
      await expect(client.submitPayout(payout)).rejects.toBeInstanceOf(BitPayApiException);
      await expect(client.submitPayout(payout)).rejects.toEqual({
        code: '0000',
        message: '["Currency disabled for user location."]',
        name: 'BITPAY-EXCEPTION'
      });
    });
  });

  describe('Wallet', () => {
    it('should retrieve supported wallets', async () => {
      server.use(
        http.get(host + '/supportedwallets', async () => {
          return new Response(JSON.stringify(getSupportedWalletsMock));
        })
      );

      const result = await client.getSupportedWallets();

      walletInterfaceSchema.parse(result[0]);
      walletInterfaceSchema.parse(result[1]);
      expect(result.length).toBe(7);
      expect(result[0].key).toBe('bitpay');
      expect(result[0].displayName).toBe('BitPay');
      expect(result[0].avatar).toBe('bitpay-wallet.png');
      expect(result[0].currencies?.[0]?.qr?.type).toBe('BIP72b');
    });
  });

  describe('Bill', () => {
    function getBill() {
      const item1 = new Item();
      const item2 = new Item();
      item1.description = 'Test Item 1';
      item1.price = 6.0;
      item1.quantity = 1;
      item2.description = 'Test Item 2';
      item2.price = 4.0;
      item2.quantity = 1;

      const bill: BillInterface = new Bill('bill1234-ABCD', 'USD', 'john@doe.com', [item1]);
      bill.name = 'John Doe';
      bill.address1 = '2630 Hegal Place';
      bill.address2 = 'Apt 42';
      bill.city = 'Alexandria';
      bill.state = 'VA';
      bill.zip = '23242';
      bill.country = 'US';
      bill.phone = '555-123-456';
      bill.dueDate = '2021-5-31';
      bill.passProcessingFee = true;
      bill.items = [item1, item2];
      bill.token = merchantToken;
      bill.cc = ['jane@doe.com'];

      return bill;
    }

    it('should create Bill', async () => {
      server.use(
        http.post(
          host + '/bills',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            const json = (await responseResolver.request.json()) as object;
            validateSignatureRequest(responseResolver.request);
            validateRequest(json, createBillRequestMock);

            return new Response(JSON.stringify(createBillResponseMock));
          }
        )
      );

      const result = await client.createBill(getBill(), Facade.Merchant, true);
      billInterfaceSchema.parse(result);
      expect(result.token).toBe('6EBQR37MgDJPfEiLY3jtRq7eTP2aodR5V5wmXyyZhru5FM5yF4RCGKYQtnT7nhwHjA');
      expect(result.items[0].id).toBe('NV35GRWtrdB2cmGEjY4LKY');
    });

    it('should return Bill', async () => {
      server.use(
        http.get(
          host + '/bills/3Zpmji8bRKxWJo2NJbWX5H',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            validateMerchantTokenInUrl(responseResolver.request);
            validateSignatureRequest(responseResolver.request);

            return new Response(JSON.stringify(createBillResponseMock));
          }
        )
      );

      const result = await client.getBill('3Zpmji8bRKxWJo2NJbWX5H', Facade.Merchant, true);
      billInterfaceSchema.parse(result);

      expect(result.id).toBe('3Zpmji8bRKxWJo2NJbWX5H');
      expect(result.token).toBe('6EBQR37MgDJPfEiLY3jtRq7eTP2aodR5V5wmXyyZhru5FM5yF4RCGKYQtnT7nhwHjA');
      expect(result.merchant).toBe('7HyKWn3d4xdhAMQYAEVxVq');
      expect(result.items[0].id).toBe('NV35GRWtrdB2cmGEjY4LKY');
    });

    it('should return Bills', async () => {
      server.use(
        http.get(
          host + '/bills',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            validateMerchantTokenInUrl(responseResolver.request);
            validateSignatureRequest(responseResolver.request);

            return new Response(JSON.stringify(getBillsResponseMock));
          }
        )
      );

      const result = await client.getBills(null);
      billInterfaceSchema.parse(result[0]);

      expect(result[0].id).toBe('X6KJbe9RxAGWNReCwd1xRw');
      expect(result[0].token).toBe('6EBQR37MgDJPfEiLY3jtRqBMYLg8XSDqhp2kp7VSDqCMHGHnsw4bqnnwQmtehzCvSo');
      expect(result.length).toBe(2);
    });

    it('should return Bills by status', async () => {
      server.use(
        http.get(
          host + '/bills',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            validateMerchantTokenInUrl(responseResolver.request);
            validateSignatureRequest(responseResolver.request);

            const token = getParameterFromUrl(responseResolver.request.url, 'status');
            if (token !== 'draft') {
              throw new Error('Wrong parameter');
            }

            return new Response(JSON.stringify(getBillsResponseMock));
          }
        )
      );

      const result = await client.getBills('draft');

      billInterfaceSchema.parse(result[0]);
      expect(result[0].id).toBe('X6KJbe9RxAGWNReCwd1xRw');
      expect(result[0].token).toBe('6EBQR37MgDJPfEiLY3jtRqBMYLg8XSDqhp2kp7VSDqCMHGHnsw4bqnnwQmtehzCvSo');
      expect(result.length).toBe(2);
    });

    it('should update Bill', async () => {
      server.use(
        http.put(
          host + '/bills/3Zpmji8bRKxWJo2NJbWX5H',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            const json = (await responseResolver.request.json()) as { token?: string };
            validateSignatureRequest(responseResolver.request);
            validateMerchantTokenInFormData(json);
            validateRequest(json, updateBillRequestMock);

            return new Response(JSON.stringify(updateBillResponseMock));
          }
        )
      );

      const bill = getBill();
      bill.status = 'draft';
      const item = new Item();
      item.description = 'Test Item 3';
      item.price = 5.0;
      item.quantity = 1;
      const items: Array<Item> = bill.items;
      items.push(item);

      const result = await client.updateBill(bill, '3Zpmji8bRKxWJo2NJbWX5H');

      billInterfaceSchema.parse(result);
      expect(result.status).toBe('draft');
      expect(result.items.length).toBe(3);
      expect(result.items[2].price).toBe(5);
    });

    it('should deliver Bill', async () => {
      const token = '6EBQR37MgDJPfEiLY3jtRq7eTP2aodR5V5wmXyyZhru5FM5yF4RCGKYQtnT7nhwHjA';

      server.use(
        http.post(
          host + '/bills/3Zpmji8bRKxWJo2NJbWX5H/deliveries',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            const json = (await responseResolver.request.json()) as { token?: string };

            validateSignatureRequest(responseResolver.request);
            validateRequest(json, deliverBillRequestMock);

            if (json.token !== token) {
              throw new Error('Wrong token');
            }

            return new Response(JSON.stringify(deliverBillResponseMock));
          }
        )
      );

      const result = await client.deliverBill('3Zpmji8bRKxWJo2NJbWX5H', token);

      expect(result).toBe(true);
    });
  });

  describe('Currency', () => {
    it('should get currency info', async () => {
      server.use(
        http.get(host + '/currencies', () => {
          return new Response(JSON.stringify(getCurrenciesResponseMock));
        })
      );

      const result = await client.getCurrencyInfo('USD');

      currencyInterfaceSchema.parse(result);
      expect(result?.code).toBe('USD');
      expect(result?.symbol).toBe('$');
      expect(result?.name).toBe('US Dollar');
      expect(result?.minimum).toBe(0.01);
    });
  });

  describe('Invoice', () => {
    function getInvoiceExample() {
      const invoice = new Invoice(10, 'USD');
      invoice.orderId = exampleUuid;
      invoice.fullNotifications = true;
      invoice.extendedNotifications = true;
      invoice.transactionSpeed = 'medium';
      invoice.notificationURL = 'https://notification.url/aaa';
      invoice.itemDesc = 'Example';
      invoice.notificationEmail = 'notification@email.com';
      invoice.autoRedirect = true;
      invoice.forcedBuyerSelectedWallet = 'bitpay';
      const buyerData = new Buyer();
      buyerData.name = 'Marcin';
      buyerData.address1 = 'SomeStreet';
      buyerData.address2 = '911';
      buyerData.locality = 'Washington';
      buyerData.region = 'District of Columbia';
      buyerData.postalCode = '20000';
      buyerData.country = 'USA';
      buyerData.email = 'buyer@buyeremaildomain.com';
      buyerData.notify = true;
      invoice.buyer = buyerData;
      invoice.buyerProvidedInfo = <InvoiceBuyerProvidedInfo>{
        emailAddress: 'john@doe.com',
        selectedWallet: 'bitpay',
        selectedTransactionCurrency: 'BTC'
      };

      return invoice;
    }

    it('should create invoice', async () => {
      server.use(
        http.post(
          host + '/invoices',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            const json = (await responseResolver.request.json()) as object;
            validateSignatureRequest(responseResolver.request);
            validateMerchantTokenInFormData(json);
            validateRequest(json, createInvoiceRequestMock);

            return new Response(JSON.stringify(createInvoiceResponseMcok));
          }
        )
      );

      const result = await client.createInvoice(getInvoiceExample(), Facade.Merchant, true);

      invoiceSchema.parse(result);
      expect(result.id).toBe('G3viJEJgE8Jk2oekSdgT2A');
      expect(result.url).toBe('https://bitpay.com/invoice?id=G3viJEJgE8Jk2oekSdgT2A');
      expect(result.buyerProvidedInfo?.emailAddress).toBe('john@doe.com');
      expect(result.universalCodes?.paymentString).toBe('https://link.bitpay.com/i/G3viJEJgE8Jk2oekSdgT2A');
      expect(result.refundAddresses?.[0]?.n2MDYgEhxCAnuoVd1JpPmvxZShE6rQA6zv?.type).toBe('buyerSupplied');
    });

    it('should get invoice', async () => {
      server.use(
        http.get(
          host + '/invoices/G3viJEJgE8Jk2oekSdgT2A',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            validateSignatureRequest(responseResolver.request);
            validateMerchantTokenInUrl(responseResolver.request);

            return new Response(JSON.stringify(getInvoiceResponseMock));
          }
        )
      );

      const result = await client.getInvoice('G3viJEJgE8Jk2oekSdgT2A');

      invoiceSchema.parse(result);
      expect(result.id).toBe('G3viJEJgE8Jk2oekSdgT2A');
      expect(result.transactions?.[0]?.exRates?.['WBTC']).toBe(0.024436520994387978);
      expect(result.transactions?.[0]?.exRates?.['PAX']).toBe(1355.2800000000002);
      expect(result.transactions?.[0]?.exRates?.['DOGE']).toBe(2725.466119299674);
      expect(result.transactions?.[0]?.amount).toBe(739100);
      expect(result.url).toBe('https://bitpay.com/invoice?id=G3viJEJgE8Jk2oekSdgT2A');
    });

    it('should get invoice by guid', async () => {
      server.use(
        http.get(
          host + '/invoices/guid/payment1234',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            validateSignatureRequest(responseResolver.request);
            validateMerchantTokenInUrl(responseResolver.request);

            return new Response(JSON.stringify(getInvoiceResponseMock));
          }
        )
      );

      const result = await client.getInvoiceByGuid('payment1234');

      invoiceSchema.parse(result);
      expect(result.id).toBe('G3viJEJgE8Jk2oekSdgT2A');
    });

    it('should get invoices', async () => {
      server.use(
        http.get(
          host + '/invoices',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            const request: Request = responseResolver.request;
            validateSignatureRequest(request);
            validateMerchantTokenInUrl(responseResolver.request);

            const dateStart = getParameterFromUrl(request.url, 'dateStart');
            const dateEnd = getParameterFromUrl(request.url, 'dateEnd');
            const status = getParameterFromUrl(request.url, 'status');

            if (dateStart !== '2021-05-10' || dateEnd !== '2021-05-12' || status !== 'complete') {
              throw new Error('Wrong parameters');
            }

            return new Response(JSON.stringify(getInvoicesResponseMock));
          }
        )
      );

      const params = {
        dateStart: '2021-05-10',
        dateEnd: '2021-05-12',
        status: 'complete',
        orderId: null,
        page: null,
        pageSize: null,
        limit: null,
        offset: null
      };

      const results = await client.getInvoices(params);

      invoiceSchema.parse(results[0]);
      invoiceSchema.parse(results[1]);
      expect(results.length).toBe(2);
    });

    it('should pay invoice', async () => {
      server.use(
        http.put(
          host + '/invoices/pay/G3viJEJgE8Jk2oekSdgT2A',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            const json = (await responseResolver.request.json()) as object;
            validateSignatureRequest(responseResolver.request);
            validateMerchantTokenInFormData(json);
            validateRequest(json, payInvoiceRequestMock);

            return new Response(JSON.stringify(payInvoiceResponseMock));
          }
        )
      );

      const result = await client.payInvoice('G3viJEJgE8Jk2oekSdgT2A', 'complete');

      invoiceSchema.parse(result);
      expect(result.token).toBe('AShhrUJ2sEJ4stEzkt5AywcrDDE5A3SpeXsXdbU1TMVo');
    });

    it('should cancel invoice', async () => {
      server.use(
        http.delete(
          host + '/invoices/Hpqc63wvE1ZjzeeH4kEycF',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            validateSignatureRequest(responseResolver.request);
            validateMerchantTokenInUrl(responseResolver.request);

            return new Response(JSON.stringify(cancelInvoiceSuccessResponseMock));
          }
        )
      );

      const result = await client.cancelInvoice('Hpqc63wvE1ZjzeeH4kEycF');

      invoiceSchema.parse(result);
      expect(result.orderId).toBe('20210511_fghij');
    });

    it('should cancel invoice by guid', async () => {
      server.use(
        http.delete(
          host + '/invoices/guid/payment1234',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            validateSignatureRequest(responseResolver.request);
            validateMerchantTokenInUrl(responseResolver.request);

            return new Response(JSON.stringify(cancelInvoiceSuccessResponseMock));
          }
        )
      );

      const result = await client.cancelInvoiceByGuid('payment1234');

      invoiceSchema.parse(result);
      expect(result.orderId).toBe('20210511_fghij');
    });

    it('should send invoice webhook to be resent', async () => {
      const invoiceToken = 'cM78LHk17Q8fktDE6QLBBFfvH1QKBhRkHibTLcxhgzsu3VDRvSyu3CGi17DuwYxhT';
      server.use(
        http.post(
          host + '/invoices/Hpqc63wvE1ZjzeeH4kEycF/notifications',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            const json = (await responseResolver.request.json()) as object;
            validatResourceTokenInFormData(invoiceToken, json);
            validateSignatureRequest(responseResolver.request);

            return new Response(JSON.stringify(invoiceWebhookResponseMock));
          }
        )
      );

      const result = await client.requestInvoiceWebhookToBeResent('Hpqc63wvE1ZjzeeH4kEycF', invoiceToken);
      expect(result).toBe(true);
    });

    it('should retrieve an invoice event token', async () => {
      server.use(
        http.get(
          host + '/invoices/GZRP3zgNHTDf8F5BmdChKz/events',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            validateSignatureRequest(responseResolver.request);
            validateMerchantTokenInUrl(responseResolver.request);

            return new Response(JSON.stringify(getInvoiceEventTokenMock));
          }
        )
      );

      const result = await client.getInvoiceEventToken('GZRP3zgNHTDf8F5BmdChKz');

      expect(result.token).toBe('4MuqDPt93i9Xbf8SnAPniwbGeNLW8A3ScgAmukFMgFUFRqTLuuhVdAFfePPysVqL2P');
    });
  });

  describe('Ledgers', () => {
    it('should get ledger entries', async () => {
      server.use(
        http.get(
          host + '/ledgers/USD',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            const request: Request = responseResolver.request;
            validateSignatureRequest(request);
            validateMerchantTokenInUrl(request);

            const dateStart = getParameterFromUrl(request.url, 'startDate');
            const dateEnd = getParameterFromUrl(request.url, 'endDate');

            if (dateStart !== '2021-05-10' || dateEnd !== '2021-05-31') {
              throw new Error('Wrong parameters');
            }

            return new Response(JSON.stringify(getLedgerEntriesResponseMock));
          }
        )
      );

      const results = await client.getLedgerEntries(
        'USD',
        new Date('2021-05-10T03:24:00'),
        new Date('2021-05-31T03:24:00')
      );

      ledgerEntryInterfaceSchema.parse(results[0]);
      ledgerEntryInterfaceSchema.parse(results[1]);
      expect(results.length).toBe(3);
      expect(results[1].code).toBe(1023);
      expect(results[1].invoiceId).toBe('Hpqc63wvE1ZjzeeH4kEycF');
    });

    it('should get ledgers', async () => {
      server.use(
        http.get(
          host + '/ledgers',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            validateSignatureRequest(responseResolver.request);
            validateMerchantTokenInUrl(responseResolver.request);

            return new Response(JSON.stringify(getLedgersResponseMock));
          }
        )
      );

      const results = await client.getLedgers();

      ledgerInterfaceSchema.parse(results[0]);
      ledgerInterfaceSchema.parse(results[1]);
      ledgerInterfaceSchema.parse(results[2]);
      expect(results.length).toBe(3);
      expect(results[0].currency).toBe('EUR');
      expect(results[1].currency).toBe('USD');
      expect(results[2].currency).toBe('BTC');
      expect(results[1].balance).toBe(2389.82);
    });
  });

  describe('Payout', () => {
    it('should submit payout', async () => {
      server.use(
        http.post(
          host + '/payouts',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            const json = (await responseResolver.request.json()) as object;
            validateSignatureRequest(responseResolver.request);
            validateRequest(json, createPayoutRequestMock);

            return new Response(JSON.stringify(createPayoutResponseMock));
          }
        )
      );

      const payout = new Payout(10, 'USD', 'GBP');
      payout.token = payoutToken;
      payout.reference = 'payout_20210527';
      payout.notificationEmail = 'merchant@email.com';
      payout.notificationURL = 'https://yournotiticationURL.com/wed3sa0wx1rz5bg0bv97851eqx';
      payout.email = 'john@doe.com';
      payout.label = 'John Doe';

      const result = await client.submitPayout(payout);

      payoutInterfaceSchema.parse(result);
      expect(result.status).toBe('new');
      expect(result.token).toBe('6RZSTPtnzEaroAe2X4YijenRiqteRDNvzbT8NjtcHjUVd9FUFwa7dsX8RFgRDDC5SL');
      expect(result.email).toBe('john@doe.com');
    });

    it('should get payout', async () => {
      server.use(
        http.get(
          host + '/payouts/JMwv8wQCXANoU2ZZQ9a9GH',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            validateSignatureRequest(responseResolver.request);
            validatePayoutTokenInUrl(responseResolver.request);

            return new Response(JSON.stringify(getPayoutResponseMock));
          }
        )
      );

      const result = await client.getPayout('JMwv8wQCXANoU2ZZQ9a9GH');

      payoutInterfaceSchema.parse(result);
      expect(result.status).toBe('complete');
      expect(result.token).toBe('6RZSTPtnzEaroAe2X4YijenRiqteRDNvzbT8NjtcHjUVd9FUFwa7dsX8RFgRDDC5SL');
      expect(result.email).toBe('john@doe.com');
    });

    it('should get payouts', async () => {
      server.use(
        http.get(
          host + '/payouts',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            const request: Request = responseResolver.request;
            validateSignatureRequest(request);
            validatePayoutTokenInUrl(request);

            const dateStart = getParameterFromUrl(request.url, 'startDate');
            const dateEnd = getParameterFromUrl(request.url, 'endDate');

            if (dateStart !== '2021-05-27' || dateEnd !== '2021-05-31') {
              throw new Error('Wrong parameters');
            }

            return new Response(JSON.stringify(getPayoutsResponseMock));
          }
        )
      );

      const params = {
        startDate: '2021-05-27',
        endDate: '2021-05-31'
      };

      const results = await client.getPayouts(params);

      payoutInterfaceSchema.parse(results[0]);
      payoutInterfaceSchema.parse(results[1]);
      expect(results[0].id).toBe('JMwv8wQCXANoU2ZZQ9a9GH');
      expect(results[0].email).toBe('john@doe.com');
      expect(results[1].id).toBe('KMXZeQigXG6T5abzCJmTcH');
    });

    it('should cancel payout', async () => {
      server.use(
        http.delete(
          host + '/payouts/KMXZeQigXG6T5abzCJmTcH',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            validateSignatureRequest(responseResolver.request);
            validatePayoutTokenInUrl(responseResolver.request);

            return new Response(JSON.stringify(cancelPayoutResponseMock));
          }
        )
      );

      const results = await client.cancelPayout('KMXZeQigXG6T5abzCJmTcH');

      expect(results).toBe(true);
    });

    it('should submit payouts', async () => {
      server.use(
        http.post(
          host + '/payouts/group',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            const json = (await responseResolver.request.json()) as object;
            validateSignatureRequest(responseResolver.request);
            validateRequest(json, createPayoutGroupRequestMock);

            return new Response(JSON.stringify(createPayoutGroupResponseMock));
          }
        )
      );

      const notificationURL = 'https://yournotiticationURL.com/wed3sa0wx1rz5bg0bv97851eqx';
      const shopperId = '7qohDf2zZnQK5Qanj8oyC2';

      const payout = new Payout(10, 'USD', 'USD');
      payout.reference = 'payout_20210527';
      payout.notificationEmail = 'merchant@email.com';
      payout.notificationURL = notificationURL;
      payout.email = 'john@doe.com';
      payout.recipientId = 'LDxRZCGq174SF8AnQpdBPB';
      payout.shopperId = shopperId;

      const result: PayoutGroupInterface = await client.submitPayouts([payout]);
      const firstPayout = result.payouts[0];
      const firstFailed = result.failed[0];

      payoutGroupInterfaceSchema.parse(result);
      payoutInterfaceSchema.parse(firstPayout);
      payoutGroupFailedInterfaceSchema.parse(firstFailed);
      expect(result.payouts.length).toBe(1);
      expect(firstPayout.notificationURL).toBe(notificationURL);
      expect(firstPayout.shopperId).toBe(shopperId);
      expect(firstFailed.errMessage).toBe('Ledger currency is required');
      expect(firstFailed.payee).toBe('john@doe.com');
    });

    it('should cancel payouts', async () => {
      const groupId = '12345';

      server.use(
        http.delete(
          host + '/payouts/group/' + groupId,
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            validateSignatureRequest(responseResolver.request);
            return new Response(JSON.stringify(cancelPayoutGroupResponseMock));
          }
        )
      );

      const result: PayoutGroupInterface = await client.cancelPayouts(groupId);
      const firstPayout = result.payouts[0];
      const firstFailed = result.failed[0];

      payoutGroupInterfaceSchema.parse(result);
      payoutInterfaceSchema.parse(firstPayout);
      payoutGroupFailedInterfaceSchema.parse(firstFailed);
      expect(result.payouts.length).toBe(2);
      expect(firstPayout.notificationURL).toBe('https://yournotiticationURL.com/wed3sa0wx1rz5bg0bv97851eqx');
      expect(firstPayout.shopperId).toBe('7qohDf2zZnQK5Qanj8oyC2');
      expect(firstFailed.errMessage).toBe('PayoutId is missing or invalid');
      expect(firstFailed.payoutId).toBe('D8tgWzn1psUua4NYWW1vYo');
    });

    it('should send request payout notification', async () => {
      server.use(
        http.post(
          host + '/payouts/JMwv8wQCXANoU2ZZQ9a9GH/notifications',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            const json = (await responseResolver.request.json()) as object;
            validateSignatureRequest(responseResolver.request);
            validatePayoutTokenInFormData(json);
            validateRequest(json, sendPayoutNotificationRequestMock);

            return new Response(JSON.stringify(sendPayoutNotificationResponseMock));
          }
        )
      );

      const results = await client.requestPayoutNotification('JMwv8wQCXANoU2ZZQ9a9GH');

      expect(results).toBe(true);
    });
  });

  describe('Payout Recipient', () => {
    it('should submit payout recipients', async () => {
      server.use(
        http.post(
          host + '/recipients',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            const json = (await responseResolver.request.json()) as object;
            validateSignatureRequest(responseResolver.request);
            validateRequest(json, submitPayoutRecipientsRequestMock);

            return new Response(JSON.stringify(submitPayoutRecipientsResponseMock));
          }
        )
      );

      const payoutRecipient1 = new PayoutRecipient('alice@email.com', 'Alice', 'https://someurl.com');
      const payoutRecipient2 = new PayoutRecipient('bob@email.com', 'Bob', 'https://someurl.com');
      const payoutRecipients = new PayoutRecipients([payoutRecipient1, payoutRecipient2]);

      const results = await client.submitPayoutRecipients(payoutRecipients);

      payoutRecipientInterfaceSchema.parse(results[0]);
      payoutRecipientInterfaceSchema.parse(results[1]);
      expect(results.length).toBe(2);
      expect(results[0].id).toBe('JA4cEtmBxCp5cybtnh1rds');
      expect(results[1].id).toBe('X3icwc4tE8KJ5hEPNPpDXW');
      expect(results[1].email).toBe('bob@email.com');
    });

    it('should get payout recipients by status', async () => {
      server.use(
        http.get(
          host + '/recipients',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            const request: Request = responseResolver.request;
            validateSignatureRequest(request);
            validatePayoutTokenInUrl(request);

            const status = getParameterFromUrl(request.url, 'status');
            if (status !== 'invited') {
              throw new Error('Wrong parameters');
            }

            return new Response(JSON.stringify(getPayoutRecipientsResponseMock));
          }
        )
      );

      const params = {
        status: 'invited'
      };

      const results = await client.getPayoutRecipients(params);

      payoutRecipientInterfaceSchema.parse(results[0]);
      payoutRecipientInterfaceSchema.parse(results[1]);
      expect(results.length).toBe(2);
      expect(results[0].id).toBe('JA4cEtmBxCp5cybtnh1rds');
      expect(results[1].id).toBe('X3icwc4tE8KJ5hEPNPpDXW');
      expect(results[1].email).toBe('bob@email.com');
    });

    it('should get payout recipient', async () => {
      server.use(
        http.get(
          host + '/recipients/JA4cEtmBxCp5cybtnh1rds',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            validateSignatureRequest(responseResolver.request);
            validatePayoutTokenInUrl(responseResolver.request);

            return new Response(JSON.stringify(getPayoutRecipientResponseMock));
          }
        )
      );

      const result = await client.getPayoutRecipient('JA4cEtmBxCp5cybtnh1rds');

      payoutRecipientInterfaceSchema.parse(result);
      expect(result.email).toBe('john.smith@email.com');
      expect(result.label).toBe('John Smith');
      expect(result.id).toBe('JA4cEtmBxCp5cybtnh1rds');
      expect(result.status).toBe('invited');
    });

    it('should update payout recipient', async () => {
      server.use(
        http.put(
          host + '/recipients/X3icwc4tE8KJ5hEPNPpDXW',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            const json = (await responseResolver.request.json()) as object;
            validateSignatureRequest(responseResolver.request);
            validatePayoutTokenInFormData(json);
            validateRequest(json, {
              email: 'bob@email.com',
              label: 'Bob123',
              notificationURL: 'https://someurl.com',
              token: 'somePayoutToken',
              guid: 'ee26b5e0-9185-493e-bc12-e846d5fcf07c'
            });

            return new Response(JSON.stringify(updatePayoutRecipientResponseMock));
          }
        )
      );

      const payoutRecipient = new PayoutRecipient('bob@email.com', 'Bob123', 'https://someurl.com');

      payoutRecipientInterfaceSchema.parse(payoutRecipient);
      const result = await client.updatePayoutRecipient('X3icwc4tE8KJ5hEPNPpDXW', payoutRecipient);
      expect(result.label).toBe('Bob123');
    });

    it('should delete payout recipient', async () => {
      server.use(
        http.delete(
          host + '/recipients/X3icwc4tE8KJ5hEPNPpDXW',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            validateSignatureRequest(responseResolver.request);
            validatePayoutTokenInUrl(responseResolver.request);

            return new Response(JSON.stringify(deletePayoutRecipientResponseMock));
          }
        )
      );

      const result = await client.deletePayoutRecipient('X3icwc4tE8KJ5hEPNPpDXW');
      expect(result).toBe(true);
    });
  });

  describe('Rates', () => {
    it('should get rate', async () => {
      server.use(
        http.get(host + '/rates/BCH/USD', () => {
          return new Response(JSON.stringify(getRateResponseMock));
        })
      );

      const result: RateInterface = await client.getRate('BCH', 'USD');

      rateInterfaceSchema.parse(result);
      expect(result.rate).toBe(100.99);
    });

    it('should get rates', async () => {
      server.use(
        http.get(host + '/rates', () => {
          return new Response(JSON.stringify(getRatesResponseMock));
        })
      );

      const results: Rates = await client.getRates(null);

      rateInterfaceSchema.parse(results.getRates()[0]);
      expect(results.getRates().length).toBe(183);
    });

    it('should get rates by base currency', async () => {
      server.use(
        http.get(host + '/rates/BTC', () => {
          return new Response(JSON.stringify(getRatesResponseMock));
        })
      );

      const results: Rates = await client.getRates('BTC');

      rateInterfaceSchema.parse(results.getRates()[0]);
      expect(results.getRates().length).toBe(183);
    });
  });

  describe('Refund', () => {
    it('should create refund', async () => {
      server.use(
        http.post(
          host + '/refunds',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            const json = (await responseResolver.request.json()) as object;
            validateSignatureRequest(responseResolver.request);
            validateRequest(json, {
              token: 'someMerchantToken',
              invoiceId: 'Hpqc63wvE1ZjzeeH4kEycF',
              amount: 10,
              guid: 'ee26b5e0-9185-493e-bc12-e846d5fcf07c'
            });

            return new Response(JSON.stringify(createRefundResponseMock));
          }
        )
      );

      const refund = new Refund(10.0, 'Hpqc63wvE1ZjzeeH4kEycF', 'token');

      const result = await client.createRefund(refund);

      refundInterfaceSchema.parse(result);
      expect(result.guid).toBe('ee26b5e0-9185-493e-bc12-e846d5fcf07c');
      expect(result.amount).toBe(10);
      expect(result.invoice).toBe('Hpqc63wvE1ZjzeeH4kEycF');
    });

    it('should get refund', async () => {
      server.use(
        http.get(
          host + '/refunds/WoE46gSLkJQS48RJEiNw3L',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            validateMerchantTokenInUrl(responseResolver.request);
            validateSignatureRequest(responseResolver.request);

            return new Response(JSON.stringify(createRefundResponseMock));
          }
        )
      );

      const result = await client.getRefund('WoE46gSLkJQS48RJEiNw3L');

      refundInterfaceSchema.parse(result);
      expect(result.guid).toBe('ee26b5e0-9185-493e-bc12-e846d5fcf07c');
      expect(result.amount).toBe(10);
      expect(result.invoice).toBe('Hpqc63wvE1ZjzeeH4kEycF');
    });

    it('should get refund by guid', async () => {
      server.use(
        http.get(
          host + '/refunds/guid/ee26b5e0-9185-493e-bc12-e846d5fcf07c',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            validateMerchantTokenInUrl(responseResolver.request);
            validateSignatureRequest(responseResolver.request);

            return new Response(JSON.stringify(createRefundResponseMock));
          }
        )
      );

      const result = await client.getRefundByGuid('ee26b5e0-9185-493e-bc12-e846d5fcf07c');

      refundInterfaceSchema.parse(result);
      expect(result.id).toBe('WoE46gSLkJQS48RJEiNw3L');
      expect(result.amount).toBe(10);
      expect(result.invoice).toBe('Hpqc63wvE1ZjzeeH4kEycF');
    });

    it('should get refunds by invoice id', async () => {
      server.use(
        http.get(
          host + '/refunds',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            const request: Request = responseResolver.request;
            validateMerchantTokenInUrl(request);
            validateSignatureRequest(request);

            if (getParameterFromUrl(request.url, 'invoiceId') !== 'Hpqc63wvE1ZjzeeH4kEycF') {
              throw new Error('Missing invoiceId');
            }

            return new Response(JSON.stringify(createRefundResponseMock));
          }
        )
      );

      const result: any = await client.getRefunds('Hpqc63wvE1ZjzeeH4kEycF');

      refundInterfaceSchema.parse(result);
      expect(result.id).toBe('WoE46gSLkJQS48RJEiNw3L');
      expect(result.amount).toBe(10);
      expect(result.invoice).toBe('Hpqc63wvE1ZjzeeH4kEycF');
    });

    it('should update refund', async () => {
      server.use(
        http.put(
          host + '/refunds/WoE46gSLkJQS48RJEiNw3L',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            const json = (await responseResolver.request.json()) as object;
            validateSignatureRequest(responseResolver.request);
            validateMerchantTokenInFormData(json);
            validateRequest(json, updateRefundRequestMock);

            return new Response(JSON.stringify(updateRefundResponseMock));
          }
        )
      );

      const result = await client.updateRefund('WoE46gSLkJQS48RJEiNw3L', 'created');

      refundInterfaceSchema.parse(result);
      expect(result.id).toBe('WoE46gSLkJQS48RJEiNw3L');
      expect(result.status).toBe('created');
      expect(result.invoice).toBe('Hpqc63wvE1ZjzeeH4kEycF');
    });

    it('should update refund by guid', async () => {
      server.use(
        http.put(
          host + '/refunds/guid/ee26b5e0-9185-493e-bc12-e846d5fcf07c',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            const json = (await responseResolver.request.json()) as object;
            validateSignatureRequest(responseResolver.request);
            validateMerchantTokenInFormData(json);
            validateRequest(json, updateRefundRequestMock);

            return new Response(JSON.stringify(updateRefundResponseMock));
          }
        )
      );

      const result = await client.updateRefundByGuid('ee26b5e0-9185-493e-bc12-e846d5fcf07c', 'created');

      refundInterfaceSchema.parse(result);
      expect(result.id).toBe('WoE46gSLkJQS48RJEiNw3L');
      expect(result.status).toBe('created');
      expect(result.invoice).toBe('Hpqc63wvE1ZjzeeH4kEycF');
    });

    it('should send refund notification', async () => {
      const refundToken = 'cM78LHk17Q8fktDE6QLBBFfvH1QKBhRkHibTLcxhgzsu3VDRvSyu3CGi17DuwYxhT';
      server.use(
        http.post(
          host + '/refunds/WoE46gSLkJQS48RJEiNw3L/notifications',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            const json = (await responseResolver.request.json()) as object;
            validateSignatureRequest(responseResolver.request);
            validatResourceTokenInFormData(refundToken, json);

            return new Response(JSON.stringify(sendRefundNotificationResponseMock));
          }
        )
      );

      const result = await client.sendRefundNotification('WoE46gSLkJQS48RJEiNw3L', refundToken);
      expect(result).toBe(true);
    });

    it('should cancel refund', async () => {
      server.use(
        http.delete(
          host + '/refunds/WoE46gSLkJQS48RJEiNw3L',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            validateSignatureRequest(responseResolver.request);
            validateMerchantTokenInUrl(responseResolver.request);

            return new Response(JSON.stringify(cancelRefundResponseMock));
          }
        )
      );

      const result = await client.cancelRefund('WoE46gSLkJQS48RJEiNw3L');

      refundInterfaceSchema.parse(result);
      expect(result.invoice).toBe('Hpqc63wvE1ZjzeeH4kEycF');
      expect(result.reference).toBe('Test refund');
    });

    it('should cancel refund by guid', async () => {
      server.use(
        http.delete(
          host + '/refunds/guid/WoE46gSLkJQS48RJEiNw3L',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            validateSignatureRequest(responseResolver.request);
            validateMerchantTokenInUrl(responseResolver.request);

            return new Response(JSON.stringify(cancelRefundResponseMock));
          }
        )
      );

      const result = await client.cancelRefundByGuid('WoE46gSLkJQS48RJEiNw3L');

      refundInterfaceSchema.parse(result);
      expect(result.invoice).toBe('Hpqc63wvE1ZjzeeH4kEycF');
      expect(result.reference).toBe('Test refund');
    });
  });

  describe('Settlement', () => {
    it('should get settlements', async () => {
      server.use(
        http.get(
          host + '/settlements',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            const request = responseResolver.request;
            if (
              getParameterFromUrl(request.url, 'startDate') !== '2021-05-10' ||
              getParameterFromUrl(request.url, 'endDate') !== '2021-05-12' ||
              getParameterFromUrl(request.url, 'status') !== 'processing' ||
              getParameterFromUrl(request.url, 'limit') !== '100' ||
              getParameterFromUrl(request.url, 'offset') !== '0'
            ) {
              throw new Error('Wrong request parameters');
            }

            validateMerchantTokenInUrl(responseResolver.request);
            validateSignatureRequest(responseResolver.request);

            return new Response(JSON.stringify(getSettlementsResponseMock));
          }
        )
      );

      const params = {
        startDate: '2021-05-10',
        endDate: '2021-05-12',
        status: 'processing',
        limit: 100,
        offset: 0
      };

      const result = await client.getSettlements(params);

      settlementInterfaceSchema.parse(result[0]);
      settlementInterfaceSchema.parse(result[1]);
      expect(result.length).toBe(2);
      expect(result[0].id).toBe('KBkdURgmE3Lsy9VTnavZHX');
      expect(result[0].accountId).toBe('YJCgTf3jrXHkUVzLQ7y4eg');
      expect(result[0].totalAmount).toBe(22.09);
      expect(result[1].id).toBe('RPWTabW8urd3xWv2To989v');
    });

    it('should get settlement', async () => {
      server.use(
        http.get(
          host + '/settlements/DNFnN3fFjjzLn6if5bdGJC',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            validateMerchantTokenInUrl(responseResolver.request);
            validateSignatureRequest(responseResolver.request);

            return new Response(JSON.stringify(getSettlementResponseMock));
          }
        )
      );

      const result = await client.getSettlement('DNFnN3fFjjzLn6if5bdGJC');

      settlementInterfaceSchema.parse(result);
      expect(result.id).toBe('RPWTabW8urd3xWv2To989v');
      expect(result.accountId).toBe('YJCgTf3jrXHkUVzLQ7y4eg');
      expect(result.openingBalance).toBe(23.27);
      expect(result.payoutInfo?.account).toBe('NL85ABNA0000000000');
    });

    it('should get settlement reconciliation report', async () => {
      const token = '5T1T5yGDEtFDYe8jEVBSYLHKewPYXZrDLvZxtXBzn69fBbZYitYQYH4BFYFvvaVU7D';
      server.use(
        http.get(
          host + '/settlements/RvNuCTMAkURKimwgvSVEMP/reconciliationreport',
          async (responseResolver: ResponseResolverInfo<HttpRequestResolverExtras<PathParams>, DefaultBodyType>) => {
            if (getParameterFromUrl(responseResolver.request.url, 'token') !== token) {
              throw new Error('Missing/wrong token');
            }
            validateSignatureRequest(responseResolver.request);

            return new Response(JSON.stringify(getSettlementReconciliationReportResponseMock));
          }
        )
      );

      const result = await client.getSettlementReconciliationReport('RvNuCTMAkURKimwgvSVEMP', token);

      settlementInterfaceSchema.parse(result);
      expect(result.id).toBe('RvNuCTMAkURKimwgvSVEMP');
      expect(result.accountId).toBe('YJCgTf3jrXHkUVzLQ7y4eg');
      expect(result.openingBalance).toBe(23.13);
      expect(result.payoutInfo?.iban).toBe('NL85ABNA0000000000');
      expect(result.ledgerEntries?.length).toBe(42);
    });
  });
});
