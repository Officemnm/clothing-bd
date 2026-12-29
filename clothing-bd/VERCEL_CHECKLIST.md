# ✅ Vercel Environment Variables Checklist

## 🔴 CRITICAL - Must Have (Application Won't Work Without These)

### **Database & Authentication:**
```bash
✅ MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/
✅ MONGODB_DB_NAME=clothing_bd_db
✅ JWT_SECRET=your_jwt_secret_key_here
```

### **ERP Authentication (Required for ALL ERP Features):**
```bash
✅ ERP_LOGIN_URL=http://180.92.235.190:8022/login.php
✅ ERP_USERNAME=your_erp_username
✅ ERP_PASSWORD=your_erp_password
```

---

## 🟡 IMPORTANT - Report URLs (Each Report Needs Its URL)

### **Closing Report:**
```bash
✅ ERP_REPORT_URL=http://180.92.235.190:8022/erp/production/reports/requires/closing_report_controller.php

# Alternative name (also works):
# ERP_CLOSING_REPORT_URL=http://180.92.235.190:8022/erp/production/reports/requires/closing_report_controller.php
```

### **Sewing Closing Report:**
```bash
✅ ERP_SEWING_REPORT_URL=http://180.92.235.190:8022/erp/production/reports/requires/sewing_input_and_output_report_controller.php

# Standard name (also works):
# ERP_SEWING_CLOSING_URL=http://180.92.235.190:8022/erp/production/reports/requires/sewing_input_and_output_report_controller.php
```
**Note:** You currently have `ERP_SEWING_REPORT_URL` - this works! ✅

### **Challan Report:**
```bash
✅ ERP_CHALLAN_REPORT_URL=http://180.92.235.190:8022/erp/production/reports/requires/challan_report_controller.php
```

---

## 🟢 OPTIONAL - Have Fallbacks (Will Use Defaults if Not Set)

### **Hourly Report:**
```bash
ERP_HOURLY_REPORT_URL=http://180.92.235.190:8022/erp/production/reports/requires/company_wise_hourly_production_monitoring_chaity_v2_controller.php
ERP_HOURLY_REPORT_REFERER=http://180.92.235.190:8022/erp/production/reports/company_wise_hourly_production_monitoring_chaity_v2.php?permission=1_1_1_1
```

### **Factory Report:**
```bash
ERP_FACTORY_REPORT_URL=http://180.92.235.190:8022/erp/production/reports/requires/factory_monthly_production_report_controller_chaity.php
ERP_FACTORY_REPORT_REFERER=http://180.92.235.190:8022/erp/production/reports/factory_monthly_production_report_chaity.php?permission=1_1_1_1
```

### **Other URLs:**
```bash
ERP_HOST=180.92.235.190:8022
ERP_BUNDLE_CONTROLLER_URL=http://180.92.235.190:8022/erp/production/reports/requires/bundle_controller.php
ERP_SEWING_CLOSING_REFERER=http://180.92.235.190:8022/erp/production/reports/sewing_input_and_output_report.php?permission=1_1_1_1
```

### **Cron (Optional):**
```bash
CRON_SECRET=your_cron_secret_key
```

---

## 📊 Feature Impact Table

| Feature | Required Variables | Status | Impact if Missing |
|---------|-------------------|--------|-------------------|
| **Login System** | `MONGODB_URI`, `MONGODB_DB_NAME`, `JWT_SECRET` | 🔴 Critical | Cannot login |
| **All ERP Reports** | `ERP_LOGIN_URL`, `ERP_USERNAME`, `ERP_PASSWORD` | 🔴 Critical | No ERP access |
| **Closing Report** | `ERP_REPORT_URL` | 🟡 Important | Report fails |
| **Sewing Report** | `ERP_SEWING_REPORT_URL` or `ERP_SEWING_CLOSING_URL` | 🟡 Important | Report fails |
| **Challan Report** | `ERP_CHALLAN_REPORT_URL` | 🟡 Important | Report fails |
| **Hourly Report** | `ERP_HOURLY_REPORT_URL` | 🟢 Optional | Uses default |
| **Factory Report** | `ERP_FACTORY_REPORT_URL` | 🟢 Optional | Uses default |

---

## 🔍 How to Check Your Current Vercel Setup

### **Method 1: Vercel Dashboard**
1. Go to: https://vercel.com/dashboard
2. Select project: `clothing-bd`
3. Settings → Environment Variables
4. Check against this list

### **Method 2: Vercel CLI**
```bash
vercel env ls
```

---

## ⚠️ Potential Issues & Solutions

### **Issue 1: Closing Report Not Working**
**Symptom:** "Failed to fetch data" error on Closing Report page

**Check:**
```bash
❓ Is ERP_REPORT_URL set in Vercel?
```

**Solution:**
```bash
# Add in Vercel:
ERP_REPORT_URL=http://180.92.235.190:8022/erp/production/reports/requires/closing_report_controller.php
```

---

### **Issue 2: Challan Report Failing**
**Symptom:** Challan report generation fails

**Check:**
```bash
❓ Is ERP_CHALLAN_REPORT_URL set in Vercel?
```

**Solution:**
```bash
# Add in Vercel:
ERP_CHALLAN_REPORT_URL=http://180.92.235.190:8022/erp/production/reports/requires/challan_report_controller.php
```

---

### **Issue 3: All Reports Failing**
**Symptom:** All ERP reports show authentication error

**Check:**
```bash
❓ Are ERP_LOGIN_URL, ERP_USERNAME, ERP_PASSWORD set?
```

**Solution:**
```bash
# Add in Vercel:
ERP_LOGIN_URL=http://180.92.235.190:8022/login.php
ERP_USERNAME=your_actual_username
ERP_PASSWORD=your_actual_password
```

---

### **Issue 4: Sewing Report Name Mismatch**
**Status:** ✅ Already Fixed!

**Your Setup:**
```bash
ERP_SEWING_REPORT_URL=http://... ✅ (Works!)
```

**Code Now Accepts Both:**
- `ERP_SEWING_CLOSING_URL` (standard)
- `ERP_SEWING_REPORT_URL` (your name) ✅

**No Action Needed!**

---

## 📋 Minimum Required Variables Checklist

For the application to work, you MUST have these:

```bash
☑️ MONGODB_URI
☑️ MONGODB_DB_NAME
☑️ JWT_SECRET
☑️ ERP_LOGIN_URL
☑️ ERP_USERNAME
☑️ ERP_PASSWORD
```

For specific reports to work:

```bash
☑️ ERP_REPORT_URL (Closing Report)
☑️ ERP_SEWING_REPORT_URL (Sewing Report) - You have this ✅
☑️ ERP_CHALLAN_REPORT_URL (Challan Report)
```

Everything else has fallback defaults and is optional. ✅

---

## 🚀 Quick Setup Guide

### **Step 1: Essential Variables (Must Have)**
Add these to Vercel first:
```bash
MONGODB_URI=mongodb+srv://...
MONGODB_DB_NAME=clothing_bd_db
JWT_SECRET=your_secret
ERP_LOGIN_URL=http://180.92.235.190:8022/login.php
ERP_USERNAME=your_username
ERP_PASSWORD=your_password
```

### **Step 2: Report URLs (Add as Needed)**
Add URLs for reports you use:
```bash
ERP_REPORT_URL=http://...  # Closing Report
ERP_CHALLAN_REPORT_URL=http://...  # Challan Report
# ERP_SEWING_REPORT_URL - You already have this ✅
```

### **Step 3: Deploy**
```bash
# Changes take effect on next deployment
# Vercel auto-deploys on git push, or:
vercel --prod
```

---

## 🎯 Your Current Status

Based on your message, you have:

✅ `ERP_SEWING_REPORT_URL` - Sewing Report working!

Potentially missing:
❓ `ERP_REPORT_URL` - For Closing Report
❓ `ERP_CHALLAN_REPORT_URL` - For Challan Report
❓ `ERP_LOGIN_URL`, `ERP_USERNAME`, `ERP_PASSWORD` - For ERP access

**Check your Vercel dashboard and add any missing variables!**

---

## 📞 Support

If a feature is not working:

1. ✅ Check this checklist
2. ✅ Verify variable is in Vercel
3. ✅ Check variable name matches exactly
4. ✅ Redeploy after adding variables
5. ✅ Test the specific feature

---

## 🎉 Summary

**Code Now Has Fallbacks For:**
- ✅ Sewing Closing Report (supports both names)
- ✅ Closing Report (has default URL)
- ✅ Challan Report (has default URL)
- ✅ Hourly Report (has default URL)
- ✅ Factory Report (has default URL)

**Result:** More flexible and forgiving! Even if some env variables are missing, the app will try to use defaults. 🚀

