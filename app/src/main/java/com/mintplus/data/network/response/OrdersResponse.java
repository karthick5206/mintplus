package com.mintplus.data.network.response;

import com.google.gson.annotations.SerializedName;

import java.util.ArrayList;

public class OrdersResponse {

    @SerializedName("ServerMsg")
    public ServerMsg ServerMsg;

    public OrdersResponse(ServerMsg aServerMsg) {
        this.ServerMsg = aServerMsg;
    }

    public ArrayList<OrderList> OrderList;

    public class OrderList {
        public String InvoiceURL;

        public String HouseNo;

        public String OfferAmount;

        public String OfferCode;

        public String Rewards;

        public String OrderStatus;

        public String OrderCost;

        public ArrayList<ProductList> ProductList;

        public String Address;

        public String State;

        public String Landmark;

        public String City;

        public String OrderID;

        public String AddressType;

        public String District;

        public String Pincode;

        public String OrderDate;

        public String PaymentMode;

        public String GSTTotal;

    }

}
