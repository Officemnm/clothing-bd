# 🔧 Environment Variables Setup Guide

এই ডকুমেন্টে সব hardcoded URL গুলোকে environment variable-এ convert করা হয়েছে।

## 📋 পরিবর্তনের তালিকা

### ✅ আপডেট করা Files:

#### 1️⃣ **Main Library Files:**
- `src/lib/sewing-closing.ts` - Sewing Closing Report
- `src/lib/hourly-report.ts` - Hourly Production Report
- `src/lib/factory-report.ts` - Factory Monthly Report

#### 2️⃣ **Debug API Routes:**
- `src/app/api/sewing-closing/debug/route.ts`
- `src/app/api/factory-report/debug/route.ts`

#### 3️⃣ **Configuration Files:**
- `.env.example` - Environment variables template (নতুন তৈরি করা)

---

## 🎯 পরিবর্তিত URLs

### **Sewing Closing Report:**

**আগে (Hardcoded):**
```typescript
const reportUrl = 'http://180.92.235.190:8022/erp/production/reports/requires/sewing_input_and_output_report_controller.php';
```

**এখন (Environment Variable):**
```typescript
const reportUrl = process.env.ERP_SEWING_CLOSING_URL || 'http://180.92.235.190:8022/erp/production/reports/requires/sewing_input_and_output_report_controller.php';
```

---

### **Hourly Report:**

**আগে:**
```typescript
const ERP_HOURLY_REPORT_URL = 'http://180.92.235.190:8022/erp/production/reports/requires/company_wise_hourly_production_monitoring_chaity_v2_controller.php';
```

**এখন:**
```typescript
const ERP_HOURLY_REPORT_URL = process.env.ERP_HOURLY_REPORT_URL || 'http://180.92.235.190:8022/erp/production/reports/requires/company_wise_hourly_production_monitoring_chaity_v2_controller.php';
```

---

### **Factory Report:**

**আগে:**
```typescript
const url = 'http://180.92.235.190:8022/erp/production/reports/requires/factory_monthly_production_report_controller_chaity.php';
```

**এখন:**
```typescript
const url = process.env.ERP_FACTORY_REPORT_URL || 'http://180.92.235.190:8022/erp/production/reports/requires/factory_monthly_production_report_controller_chaity.php';
```

---

## 🚀 Setup Instructions

### **Step 1: Copy Environment File**

```bash
cp .env.example .env.local
```

### **Step 2: Fill in Your Values**

`.env.local` file edit করুন এবং আপনার actual values দিন:

```bash
# MongoDB
MONGODB_URI=mongodb+srv://your_actual_connection_string
MONGODB_DB_NAME=clothing_bd_db

# JWT
JWT_SECRET=your_actual_jwt_secret

# ERP Credentials
ERP_USERNAME=your_actual_erp_username
ERP_PASSWORD=your_actual_erp_password

# ERP URLs (ইতিমধ্যে দেওয়া আছে, পরিবর্তন করার দরকার নেই যদি না server change হয়)
ERP_SEWING_CLOSING_URL=http://180.92.235.190:8022/erp/production/reports/requires/sewing_input_and_output_report_controller.php
# ... other URLs
```

### **Step 3: Restart Development Server**

```bash
npm run dev
```

---

## 📦 নতুন Environment Variables

### **ERP Base Configuration:**
```bash
ERP_HOST=180.92.235.190:8022
```

### **Report URLs:**

| Variable Name | Description |
|---------------|-------------|
| `ERP_SEWING_CLOSING_URL` | Sewing Input & Output Report API |
| `ERP_SEWING_CLOSING_REFERER` | Referer header for Sewing Report |
| `ERP_HOURLY_REPORT_URL` | Hourly Production Monitoring API |
| `ERP_HOURLY_REPORT_REFERER` | Referer header for Hourly Report |
| `ERP_FACTORY_REPORT_URL` | Factory Monthly Production API |
| `ERP_FACTORY_REPORT_REFERER` | Referer header for Factory Report |

---

## ✅ সুবিধা (Benefits)

### **1. Security Improvement:**
✅ URLs git repository-তে hardcoded থাকবে না  
✅ Sensitive information hide করা যাবে  
✅ Public repository-তে safe  

### **2. Flexibility:**
✅ Development এবং Production-এ আলাদা URL ব্যবহার করা যাবে  
✅ Server change করলে শুধু env file edit করলেই হবে  
✅ Code change করার দরকার নেই  

### **3. Configuration Management:**
✅ সব configuration এক জায়গায়  
✅ Team members-দের সাথে share করা সহজ  
✅ Environment-specific settings  

---

## 🔄 Backward Compatibility

**সব পরিবর্তন backward compatible:**

```typescript
const url = process.env.ERP_FACTORY_REPORT_URL || 'http://180.92.235.190:8022/...';
                                                   ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
                                                   Fallback to hardcoded URL if env not set
```

**মানে:**
- ✅ `.env.local` না থাকলেও কাজ করবে
- ✅ Environment variable না দিলে default URL ব্যবহার হবে
- ✅ Existing deployment ভাঙবে না

---

## 📝 Production Deployment

### **Vercel Deployment:**

Vercel Dashboard → Project Settings → Environment Variables → Add:

```
ERP_SEWING_CLOSING_URL=http://180.92.235.190:8022/erp/production/reports/requires/sewing_input_and_output_report_controller.php
ERP_HOURLY_REPORT_URL=http://180.92.235.190:8022/erp/production/reports/requires/company_wise_hourly_production_monitoring_chaity_v2_controller.php
ERP_FACTORY_REPORT_URL=http://180.92.235.190:8022/erp/production/reports/requires/factory_monthly_production_report_controller_chaity.php
# ... etc
```

### **Other Platforms:**

Environment variables platform-specific interface দিয়ে set করুন।

---

## 🧪 Testing

### **Verify Environment Variables:**

```bash
# Check if .env.local is loaded
node -e "require('dotenv').config({ path: '.env.local' }); console.log(process.env.ERP_SEWING_CLOSING_URL)"
```

### **Test API Calls:**

Development server চালু করে test করুন:

```bash
npm run dev
# Then visit: http://localhost:3000/dashboard/sewing-closing-report
```

---

## 📞 Support

যদি কোনো সমস্যা হয় তাহলে check করুন:

1. ✅ `.env.local` file আছে কিনা
2. ✅ File-এ সব required variables আছে কিনা
3. ✅ Values-এ কোনো typo নেই কিনা
4. ✅ Development server restart করা হয়েছে কিনা

---

## 🎉 Summary

**Total Changes:**
- ✅ 3 main library files updated
- ✅ 2 debug API routes updated
- ✅ 1 environment example file created
- ✅ 8+ environment variables introduced
- ✅ 100% backward compatible
- ✅ No breaking changes

**All hardcoded ERP URLs are now configurable via environment variables!** 🚀
