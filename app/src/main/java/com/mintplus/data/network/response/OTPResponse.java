package com.mintplus.data.network.response;

import com.google.gson.annotations.SerializedName;

import java.util.List;

public class OTPResponse {
    public int Type;

    @SerializedName("ServerMsg")public ServerMsg ServerMsg;

    public OTPResponse(ServerMsg aServerMsg){
        this.ServerMsg=aServerMsg;
    }

    public CustomerData CustomerData;

    public List<AddressList> AddressList;


}
