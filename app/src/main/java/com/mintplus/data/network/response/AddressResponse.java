package com.mintplus.data.network.response;

import com.google.gson.annotations.SerializedName;

import java.util.ArrayList;
import java.util.List;

public class AddressResponse {

    @SerializedName("ServerMsg")
    public ServerMsg ServerMsg;

    public List<AddressList> AddressList;

    public int position=0;

    public int type;

    public AddressResponse(ServerMsg aServerMsg) {
        this.ServerMsg = aServerMsg;
    }
}
