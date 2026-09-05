package com.mintplus.data.network.response;

import com.google.gson.annotations.SerializedName;

import java.util.ArrayList;

public class AllProductsResponse {

    public String BaseUrl;

    public ArrayList<ProductsList> ProductsList;

    @SerializedName("ServerMsg")
    public ServerMsg ServerMsg;

    public AllProductsResponse(ServerMsg aServerMsg) {
        this.ServerMsg = aServerMsg;
    }
}
