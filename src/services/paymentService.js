// src/services/paymentService.js
import { apiGet, apiPost, apiPut, apiDelete, apiUpload } from './api.js';
import { PAYMENT_ACCOUNTS } from '../constants/accountFlow';

class PaymentService {
  
  // Get pricing data for a specific country
  static async getPricing(country = 'default') {
    try {
      // Remove /api prefix - was '/api/pricing/country/' + country
      const response = await apiGet('/pricing/country/' + country);
      return response.data;
    } catch (error) {
      console.error('Error fetching pricing:', error);
      return this.getStaticPricing(country);
    }
  }

  // Get all pricing data
  static async getAllPricing() {
    try {
      // Remove /api prefix - was '/api/pricing'
      const response = await apiGet('/pricing');
      return response.data;
    } catch (error) {
      console.error('Error fetching all pricing:', error);
      return this.getAllStaticPricing();
    }
  }

  // Get available payment methods for a country
  static async getPaymentMethods(country) {
    try {
      // Remove /api prefix - was '/api/payment/methods/${country}'
      const response = await apiGet(`/payment/methods/${country}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching payment methods:', error);
      return this.getDefaultPaymentMethods(country);
    }
  }

  // Initialize Paystack payment
  static async initializePaystackPayment(paymentData) {
    try {
      
      const result = await apiPost('/payment/paystack/initialize', paymentData);
      
      // ✅ Explicitly return the result
      return result;
      
    } catch (error) {
      console.error('❌ PaymentService: Error:', error);
      throw error;
    }
  }

  // Initialize PayPal payment
  static async initializePayPalPayment(paymentData) {
    try {
      const response = await apiPost('/payment/paypal/create', paymentData);
      
      // ✅ Log the response to see what's coming back
      
      // ✅ Handle different response structures
      if (response && response.data) {
        return response.data;
      }
      if (response && response.approval_url) {
        return response;
      }
      if (response && response.data && response.data.approval_url) {
        return response.data;
      }
      
      return response;
    } catch (error) {
      console.error('Error initializing PayPal payment:', error);
      throw error;
    }
  }

  // Verify PayPal payment
  static async verifyPayPalPayment(paymentId) {
    try {
      const response = await apiGet(`/payment/paypal/verify/${paymentId}`);
      
      if (response && response.data) {
        return response.data;
      }
      return response;
    } catch (error) {
      console.error('Error verifying PayPal payment:', error);
      throw error;
    }
  }

  // Verify Paystack payment
  static async verifyPaystackPayment(reference) {
    try {
      // Remove /api prefix - was '/api/payment/paystack/verify/${reference}'
      const response = await apiGet(`/payment/paystack/verify/${reference}`);
      return response;
    } catch (error) {
      console.error('Error verifying Paystack payment:', error);
      throw error;
    }
  }

  // Create payment record
  static async createPaymentRecord(paymentData) {
    try {
      // Remove /api prefix - was '/api/payments'
      const response = await apiPost('/payments', paymentData);
      return response.data;
    } catch (error) {
      console.error('Error creating payment record:', error);
      throw error;
    }
  }

  // Get payment status
  static async getPaymentStatus(paymentId) {
    try {
      // Remove /api prefix - was '/api/payments/${paymentId}/status'
      const response = await apiGet(`/payments/${paymentId}/status`);
      return response.data;
    } catch (error) {
      console.error('Error getting payment status:', error);
      throw error;
    }
  }

  // Get payment by reference
  static async getPaymentByReference(reference) {
    try {
      // Remove /api prefix - was '/api/payments/reference/${reference}'
      const response = await apiGet(`/payments/reference/${reference}`);
      return response.data;
    } catch (error) {
      console.error('Error getting payment by reference:', error);
      throw error;
    }
  }

  // Update payment status
  static async updatePaymentStatus(paymentId, status, details = {}) {
    try {
      // Remove /api prefix - was '/api/payments/${paymentId}/status'
      const response = await apiPut(`/payments/${paymentId}/status`, {
        status,
        ...details
      });
      return response.data;
    } catch (error) {
      console.error('Error updating payment status:', error);
      throw error;
    }
  }

  // Get user payment history
  static async getUserPaymentHistory(userId) {
    try {
      // Remove /api prefix - was '/api/users/${userId}/payments'
      const response = await apiGet(`/users/${userId}/payments`);
      return response.data;
    } catch (error) {
      console.error('Error fetching user payment history:', error);
      throw error;
    }
  }

  // Create subscription
  static async createSubscription(subscriptionData) {
    try {
      // Remove /api prefix - was '/api/subscriptions'
      const response = await apiPost('/subscriptions', subscriptionData);
      return response.data;
    } catch (error) {
      console.error('Error creating subscription:', error);
      throw error;
    }
  }

  // Get user subscription
  static async getUserSubscription(userId) {
    try {
      // Remove /api prefix - was '/api/users/${userId}/subscription'
      const response = await apiGet(`/users/${userId}/subscription`);
      return response.data;
    } catch (error) {
      console.error('Error fetching user subscription:', error);
      throw error;
    }
  }

  // Update subscription
  static async updateSubscription(subscriptionId, updateData) {
    try {
      // Remove /api prefix - was '/api/subscriptions/${subscriptionId}'
      const response = await apiPut(`/subscriptions/${subscriptionId}`, updateData);
      return response.data;
    } catch (error) {
      console.error('Error updating subscription:', error);
      throw error;
    }
  }

  // Cancel subscription
  static async cancelSubscription(subscriptionId) {
    try {
      // Remove /api prefix - was '/api/subscriptions/${subscriptionId}'
      const response = await apiDelete(`/subscriptions/${subscriptionId}`);
      return response.data;
    } catch (error) {
      console.error('Error canceling subscription:', error);
      throw error;
    }
  }

  // Upload payment receipt
  static async uploadReceipt(paymentId, file) {
    try {
      const formData = new FormData();
      formData.append('receipt', file);
      
      // Remove /api prefix - was '/api/payments/${paymentId}/receipt'
      const response = await apiUpload(`/payments/${paymentId}/receipt`, formData);
      return response.data;
    } catch (error) {
      console.error('Error uploading receipt:', error);
      throw error;
    }
  }

  // Send payment notification
  static async sendPaymentNotification(notificationData) {
    try {
      // Remove /api prefix - was '/api/payments/notify'
      const response = await apiPost('/payments/notify', notificationData);
      return response.data;
    } catch (error) {
      console.error('Error sending payment notification:', error);
      throw error;
    }
  }

  // Get manual payment details
  static async getManualPaymentDetails(country, method) {
    try {
      // Remove /api prefix - was '/api/payment/manual/${country}/${method}'
      const response = await apiGet(`/payment/manual/${country}/${method}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching manual payment details:', error);
      return this.getStaticManualDetails(country, method);
    }
  }

  // ============ STATIC FALLBACK DATA ============

  // Only used when the server cannot be reached. Keep equal to COUNTRY_PRICING in the backend (app.py); payments always use the server's price.
  static getStaticPricing(country) {
    const plan = (currency, method, m, h, y) => ({ "1_month": m, "6_month": h, "1_year": y, currency, payment_method: method });
    const usd = {
      free: plan('USD', undefined, 0, 0, 0), basic: plan('USD', 'Paystack (Cards)', 59, 319, 566),
      pro: plan('USD', 'Paystack (Cards)', 119, 643, 1142), enterprise: plan('USD', 'Bank Transfer / Invoice', 299, 1615, 2870)
    };
    const staticPricing = {
      Ghana: {
        free: plan('GHS', undefined, 0, 0, 0), basic: plan('GHS', 'Paystack (MTN MoMo & Cards)', 120, 648, 1152),
        pro: plan('GHS', 'Paystack (MTN MoMo & Cards)', 240, 1296, 2304), enterprise: plan('GHS', 'Bank Transfer / Invoice', 600, 3240, 5760)
      },
      Qatar: {
        free: plan('QAR', undefined, 0, 0, 0), basic: plan('QAR', 'Paystack (Cards)', 120, 648, 1152),
        pro: plan('QAR', 'Paystack (Cards)', 360, 1944, 3456), enterprise: plan('QAR', 'Bank Transfer / Invoice', 900, 4860, 8640)
      }
    };
    return staticPricing[country] || usd;
  }

  static getAllStaticPricing() {
    return {
      "Ghana": this.getStaticPricing("Ghana"),
      "Qatar": this.getStaticPricing("Qatar"),
      "India": this.getStaticPricing("India"),
      "United States": this.getStaticPricing("United States"),
      "default": this.getStaticPricing("default")
    };
  }

  static getDefaultPaymentMethods(country) {
    const methods = {
      "Ghana": [
        { 
          id: 'paystack', 
          name: 'Paystack Payment', 
          provider: 'Paystack', 
          type: 'online', 
          description: 'Pay with MTN Mobile Money, Vodafone Cash, or Credit/Debit Card',
          icon: 'paystack'
        },
        { 
          id: 'bank_transfer', 
          name: 'Bank Transfer', 
          provider: 'Ecobank Ghana', 
          type: 'bank_transfer',
          description: 'Manual bank transfer for enterprise plans',
          icon: 'bank'
        }
      ],
      "Qatar": [
        { 
          id: 'qnb', 
          name: 'QNB Bank Transfer', 
          provider: 'Qatar National Bank', 
          type: 'bank_transfer',
          description: 'Direct bank transfer to QNB account',
          icon: 'bank'
        },
        { 
          id: 'paypal', 
          name: 'PayPal', 
          provider: 'PayPal', 
          type: 'online',
          description: 'Secure PayPal payment',
          icon: 'paypal'
        },
        { 
          id: 'paystack', 
          name: 'Credit Card', 
          provider: 'Paystack', 
          type: 'online',
          description: 'Pay with Credit/Debit Card',
          icon: 'credit-card'
        }
      ],
      "India": [
        { 
          id: 'paypal', 
          name: 'PayPal', 
          provider: 'PayPal', 
          type: 'online',
          description: 'Secure PayPal payment in INR',
          icon: 'paypal'
        },
        { 
          id: 'razorpay', 
          name: 'Razorpay', 
          provider: 'Razorpay', 
          type: 'online',
          description: 'UPI, Cards, Net Banking',
          icon: 'online'
        },
        { 
          id: 'bank_transfer', 
          name: 'Bank Transfer', 
          provider: 'Indian Banks', 
          type: 'bank_transfer',
          description: 'NEFT/RTGS/IMPS transfer',
          icon: 'bank'
        }
      ],
      "United States": [
        { 
          id: 'paypal', 
          name: 'PayPal', 
          provider: 'PayPal', 
          type: 'online',
          description: 'Secure PayPal payment',
          icon: 'paypal'
        },
        { 
          id: 'paystack', 
          name: 'Credit Card', 
          provider: 'Paystack', 
          type: 'online',
          description: 'Pay with Credit/Debit Card',
          icon: 'credit-card'
        },
        { 
          id: 'bank_transfer', 
          name: 'Bank Transfer', 
          provider: 'US Banks', 
          type: 'bank_transfer',
          description: 'ACH/Wire transfer',
          icon: 'bank'
        }
      ],
      "default": [
        { 
          id: 'paypal', 
          name: 'PayPal', 
          provider: 'PayPal', 
          type: 'online',
          description: 'Secure international PayPal payment',
          icon: 'paypal'
        },
        { 
          id: 'paystack', 
          name: 'Credit Card', 
          provider: 'Paystack', 
          type: 'online',
          description: 'International Credit/Debit Card',
          icon: 'credit-card'
        },
        { 
          id: 'bank_transfer', 
          name: 'Bank Transfer', 
          provider: 'International', 
          type: 'bank_transfer',
          description: 'SWIFT wire transfer',
          icon: 'bank'
        }
      ]
    };
    return methods[country] || methods.default;
  }

  static getStaticManualDetails(country, method) {
    const details = {
      // Only REAL accounts (see PAYMENT_ACCOUNTS in constants/accountFlow.js).
      "Ghana": {
        "bank_transfer": {
          "account_name": PAYMENT_ACCOUNTS.bank.accountName,
          "account_number": PAYMENT_ACCOUNTS.bank.accountNumber,
          "bank_name": PAYMENT_ACCOUNTS.bank.bankName,
          "instructions": "Make transfer to the account above. Use your email as reference."
        },
        "mobile_money": {
          "account_name": PAYMENT_ACCOUNTS.momo.accountName,
          "account_number": PAYMENT_ACCOUNTS.momo.number,
          "bank_name": PAYMENT_ACCOUNTS.momo.network,
          "instructions": "Send the exact amount to the number above. Use your email as reference."
        }
      },
      "default": {
        "bank_transfer": {
          "instructions": "Contact payments@safetytrack.com for international bank transfer details."
        },
        "paypal": {
          "paypal_email": "payments@safetytrack.com",
          "paypal_me": "https://paypal.me/safetytrack",
          "instructions": "Send payment via PayPal to email above."
        }
      }
    };
    
    if (details[country] && details[country][method]) {
      return details[country][method];
    }
    
    return details.default[method] || {
      instructions: "Contact payments@safetytrack.com for payment details."
    };
  }

  static getCurrencySymbol(currency) {
    const symbols = {
      'GHS': 'GH₵',
      'QAR': 'QR',
      'INR': '₹',
      'USD': '$',
      'EUR': '€',
      'GBP': '£'
    };
    return symbols[currency] || currency;
  }

  static formatCurrency(amount, currency) {
    if (amount === "Custom" || amount === null || amount === undefined) return "Custom Pricing";
    if (typeof amount !== 'number') amount = parseFloat(amount);
    
    const symbol = PaymentService.getCurrencySymbol(currency);
    
    // Format based on currency
    if (currency === 'INR') {
      // Indian numbering system
      if (amount >= 10000000) {
        return `${symbol}${(amount / 10000000).toFixed(2)} Cr`;
      } else if (amount >= 100000) {
        return `${symbol}${(amount / 100000).toFixed(2)} L`;
      } else {
        return `${symbol}${amount.toLocaleString('en-IN')}`;
      }
    } else {
      return `${symbol}${amount.toLocaleString()}`;
    }
  }

  static getPlanLimits(plan) {
    const staticLimits = {
      "free": {
        "uploads_per_month": 5,
        "api_calls_per_month": 50,
        "team_members": 1,
        "monitoring_stations": 1,
        "ai_requests_per_month": 10,
        "camera_feeds": 1,
        "video_analysis_minutes": 10
      },
      "basic": {
        "uploads_per_month": 100,
        "api_calls_per_month": 1000,
        "team_members": 10,
        "monitoring_stations": 5,
        "ai_requests_per_month": 100,
        "camera_feeds": 3,
        "video_analysis_minutes": 120
      },
      "pro": {
        "uploads_per_month": 500,
        "api_calls_per_month": 5000,
        "team_members": 50,
        "monitoring_stations": 20,
        "ai_requests_per_month": 500,
        "camera_feeds": 10,
        "video_analysis_minutes": 600
      },
      "enterprise": {
        "uploads_per_month": "Unlimited",
        "api_calls_per_month": "Unlimited",
        "team_members": "Unlimited",
        "monitoring_stations": "Unlimited",
        "ai_requests_per_month": "Unlimited",
        "camera_feeds": "Unlimited",
        "video_analysis_minutes": "Unlimited"
      }
    };
    return staticLimits[plan] || staticLimits.free;
  }

  static generatePaymentReference() {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 8);
    return `PAY-${timestamp}-${random}`.toUpperCase();
  }

  static getMethodIcon(method) {
    const icons = {
      'paystack': 'credit-card',
      'paypal': 'paypal',
      'qnb': 'bank',
      'bank_transfer': 'bank',
      'razorpay': 'online-payment',
      'credit_card': 'credit-card'
    };
    return icons[method] || 'bank';
  }
}

export default PaymentService;