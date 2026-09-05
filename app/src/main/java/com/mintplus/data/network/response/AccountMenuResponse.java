package com.mintplus.data.network.response;

import com.google.gson.annotations.SerializedName;

import java.util.ArrayList;

public class AccountMenuResponse {

    @SerializedName("ServerMsg")
    public ServerMsg ServerMsg;

    public AccountMenuResponse(ServerMsg aServerMsg) {
        this.ServerMsg = aServerMsg;
    }

    public ArrayList<AccountMenus> AccountMenus;


    public class AccountMenus {
        public String menuname;

        public String Is_Active;

        public String menucode;

        public String ID;

    }
}
