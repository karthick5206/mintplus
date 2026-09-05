package com.mintplus.data.network.response;

import androidx.room.ColumnInfo;
import androidx.room.Entity;
import androidx.room.PrimaryKey;

import com.google.gson.annotations.SerializedName;

@Entity(tableName = "products")
public class ProductsList {

    @ColumnInfo(name = "DeliveryCost")
    public String DeliveryCost;
    @ColumnInfo(name = "CategoryId")
    public String CategoryId;
    @ColumnInfo(name = "quantity")
    public String quantity;
    @ColumnInfo(name = "SGST")
    public String SGST;
    @ColumnInfo(name = "CGST")
    public String CGST;
    @ColumnInfo(name = "IGST")
    public String IGST;
    @ColumnInfo(name = "Units")
    public String Units;
    @ColumnInfo(name = "SelectedQuantity")
    public String SelectedQuantity;
    @ColumnInfo(name = "price")
    public String price;
    @ColumnInfo(name = "VendorID")
    public String venmasterID;
    @ColumnInfo(name = "productlogo")
    public String productlogo;
    @ColumnInfo(name = "productname")
    public String productname;
    @ColumnInfo(name = "CategoryName")
    public String CategoryName;
    @ColumnInfo(name = "Favourite")
    public String Favourite;
    @SerializedName("ID")
    @PrimaryKey(autoGenerate = true)
    public long ProductID;
    public String modifiedDate;
    public String createdDate;
    public String productsimage;
    public String description;
    public String Is_Active;
    @ColumnInfo(name = "mrp")
    public String mrp;
    @ColumnInfo(name = "productofferamt")
    public String productofferamt;


}
