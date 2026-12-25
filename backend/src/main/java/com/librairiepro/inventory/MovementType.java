package com.librairiepro.inventory;

public enum MovementType {
    SALE,           // بيع
    SALE_RETURN,    // مرتجع بيع
    PURCHASE,       // شراء
    PURCHASE_RETURN,// مرتجع شراء
    ADJUSTMENT_UP,  // تعديل زيادة
    ADJUSTMENT_DOWN,// تعديل نقص
    TRANSFER_IN,    // تحويل وارد
    TRANSFER_OUT,   // تحويل صادر
    INITIAL,        // رصيد افتتاحي
    LOSS,           // خسارة/تلف
    CORRECTION      // تصحيح
}
