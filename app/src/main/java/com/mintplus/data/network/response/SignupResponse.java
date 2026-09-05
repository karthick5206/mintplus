package com.mintplus.data.network.response;

import com.google.gson.annotations.SerializedName;

public class SignupResponse {

    @SerializedName("ServerMsg")
    public ServerMsg ServerMsg;

    public CustomerData CustomerData;

    public SignupResponse(ServerMsg aServerMsg) {
        this.ServerMsg = aServerMsg;
    }

}
