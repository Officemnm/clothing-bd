# 🚀 Vercel Environment Variables Setup

## 📋 Current Vercel Configuration Issue

### ⚠️ Variable Name Mismatch Found:

**In Vercel Dashboard:**
```
ERP_SEWING_REPORT_URL
```

**Expected by Code:**
```
ERP_SEWING_CLOSING_URL
```

---

## ✅ Solution Applied

Code now supports **BOTH** variable names for backward compatibility:

```typescript
// Checks both names, priority order:
const reportUrl = process.env.ERP_SEWING_CLOSING_URL ||  // ✅ Preferred
                  process.env.ERP_SEWING_REPORT_URL ||   // ✅ Legacy (your current Vercel name)
                  'http://...';                          // ✅ Fallback
```

---

## 🔧 Recommended Vercel Environment Variables

### **Required Variables:**

```bash
# MongoDB
MONGODB_URI=mongodb+srv://your_connection_string
MONGODB_DB_NAME=clothing_bd_db

# JWT
JWT_SECRET=your_jwt_secret_key

# Cron
CRON_SECRET=your_cron_secret_key

# ERP Authentication
ERP_LOGIN_URL=http://180.92.235.190:8022/login.php
ERP_USERNAME=your_erp_username
ERP_PASSWORD=your_erp_password

# ERP Base
ERP_HOST=180.92.235.190:8022
```

---

## 📊 ERP Report URLs

### **Option A: Use New Names (Recommended)**

```bash
# Sewing Closing Report
ERP_SEWING_CLOSING_URL=http://180.92.235.190:8022/erp/production/reports/requires/sewing_input_and_output_report_controller.php
ERP_SEWING_CLOSING_REFERER=http://180.92.235.190:8022/erp/production/reports/sewing_input_and_output_report.php?permission=1_1_1_1

# Hourly Report
ERP_HOURLY_REPORT_URL=http://180.92.235.190:8022/erp/production/reports/requires/company_wise_hourly_production_monitoring_chaity_v2_controller.php
ERP_HOURLY_REPORT_REFERER=http://180.92.235.190:8022/erp/production/reports/company_wise_hourly_production_monitoring_chaity_v2.php?permission=1_1_1_1

# Factory Report
ERP_FACTORY_REPORT_URL=http://180.92.235.190:8022/erp/production/reports/requires/factory_monthly_production_report_controller_chaity.php
ERP_FACTORY_REPORT_REFERER=http://180.92.235.190:8022/erp/production/reports/factory_monthly_production_report_chaity.php?permission=1_1_1_1

# Closing Report
ERP_REPORT_URL=http://180.92.235.190:8022/erp/production/reports/requires/closing_report_controller.php

# Challan Report
ERP_CHALLAN_REPORT_URL=http://180.92.235.190:8022/erp/production/reports/requires/challan_report_controller.php

# Bundle Controller
ERP_BUNDLE_CONTROLLER_URL=http://180.92.235.190:8022/erp/production/reports/requires/bundle_controller.php
```

---

### **Option B: Keep Your Current Name (Works Too!)**

Your current `ERP_SEWING_REPORT_URL` will work because code now checks both names! ✅

**No need to change anything in Vercel if you prefer to keep it as is.**

---

## 🎯 Migration Path

### **If you want to standardize (Optional):**

1. **Add new variable** `ERP_SEWING_CLOSING_URL` in Vercel
2. **Keep old variable** `ERP_SEWING_REPORT_URL` temporarily
3. **Test** that everything works
4. **Remove old variable** after confirmation

### **Or keep as is:**

Your current setup will work perfectly! The code now supports your naming convention. ✅

---

## 📝 How to Update Vercel Environment Variables

### **Method 1: Vercel Dashboard**

1. Go to: https://vercel.com/dashboard
2. Select your project: `clothing-bd`
3. Click: **Settings** → **Environment Variables**
4. Click **Edit** on `ERP_SEWING_REPORT_URL`
5. Either:
   - Rename to `ERP_SEWING_CLOSING_URL`, OR
   - Add new variable `ERP_SEWING_CLOSING_URL` and keep both

### **Method 2: Vercel CLI**

```bash
# Add new variable
vercel env add ERP_SEWING_CLOSING_URL production

# Remove old variable (optional)
vercel env rm ERP_SEWING_REPORT_URL production
```

---

## 🧪 Testing

After updating environment variables in Vercel:

1. **Redeploy** your application (Vercel → Deployments → Redeploy)
2. **Test** Sewing Closing Report functionality
3. **Verify** that report generation works correctly

---

## ✅ Current Status

- ✅ Code updated to support **both** variable names
- ✅ Backward compatible with your current Vercel setup
- ✅ No immediate changes required in Vercel
- ✅ Works with `ERP_SEWING_REPORT_URL` (your current name)
- ✅ Also works with `ERP_SEWING_CLOSING_URL` (new standard name)

---

## 📞 Quick Reference

**Your Current Variable (Works!):**
```bash
ERP_SEWING_REPORT_URL=http://180.92.235.190:8022/erp/production/reports/requires/sewing_input_and_output_report_controller.php
```

**Standard Name (Also Works!):**
```bash
ERP_SEWING_CLOSING_URL=http://180.92.235.190:8022/erp/production/reports/requires/sewing_input_and_output_report_controller.php
```

**Priority Order in Code:**
```
1. ERP_SEWING_CLOSING_URL (checked first)
2. ERP_SEWING_REPORT_URL (checked second - your current one)
3. Hardcoded fallback (checked last)
```

---

## 🎉 Summary

**Your Vercel environment is already configured correctly!** The code has been updated to work with your existing variable name `ERP_SEWING_REPORT_URL`. No changes needed in Vercel unless you want to standardize the naming. ✅

