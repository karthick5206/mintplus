package com.mintplus.data.network.response;

import com.google.gson.annotations.SerializedName;

import java.util.ArrayList;

public class AllCategoryResponse {

    public ArrayList<AddressList> AddressList;

    public Offersliders Offersliders;
    public ArrayList<OfferslidersImg> OfferslidersImg;

    public OrderStatus OrderStatus;

    public boolean isExpanded = false;

    public CustomerData CustomerData;

    public int TotalCategory = 0;
    public double MinOrder = 0;

    public ShopConfig ShopConfig;

    public ArrayList<CategoryList> CategoryList;

    @SerializedName("ServerMsg")
    public ServerMsg ServerMsg;

    public AllCategoryResponse(ServerMsg aServerMsg) {
        this.ServerMsg = aServerMsg;
    }

    public class OfferslidersImg {
        public String SliderImage;
    }

    public class Offersliders {
        public String offerimage1;

        public String offerimage2;

        public String offerimage3;

        public String offerimage4;

        public String offerimage5;

        public String offerimage6;

    }
}
