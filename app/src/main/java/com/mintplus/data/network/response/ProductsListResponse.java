package com.mintplus.data.network.response;

import com.google.gson.annotations.SerializedName;

import java.util.List;

public class ProductsListResponse {
    public List<ProductsList> ProductsList;

    @SerializedName("ServerMsg")
    public ServerMsg ServerMsg;

    public ProductsListResponse(ServerMsg aServerMsg) {
        this.ServerMsg = aServerMsg;
    }
}
