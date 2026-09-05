package com.mintplus.data.network.response;

import com.google.gson.annotations.SerializedName;

public class OrderDetailsResponse {

    @SerializedName("ServerMsg")
    public ServerMsg ServerMsg;

    public String Mobileno;
    public String EmailId;
    public String OrderID;
    public String appId;
    public CashFreeToken CashFreeToken;


    public OrderDetailsResponse(ServerMsg aServerMsg) {
        this.ServerMsg = aServerMsg;
    }

    public class CashFreeToken {
        public String cftoken;
    }
}
