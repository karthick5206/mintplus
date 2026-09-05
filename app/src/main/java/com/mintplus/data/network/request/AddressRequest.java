package com.mintplus.data.network.request;

public class AddressRequest {
    public String CustomerSK;
    public String houseno;
    public String address;
    public String city;
    public String pincode;
    public String coordinates;
    public String state;
    public String landmark;
    public String addresstype;
    public String AddressSK;
    public String country;
    public String district;
    public String is_default;
    public String Type;
    public String Type_;

    public AddressRequest(String customerSK) {
        this.CustomerSK = customerSK;
    }

    public AddressRequest(String customerSK,String Type,String Type_) {
        this.CustomerSK = customerSK;
        this.Type = Type;
        this.Type_ = Type_;
    }

    public AddressRequest(String customerSK, String AddressSK) {
        this.CustomerSK = customerSK;
        this.AddressSK = AddressSK;
    }

    public AddressRequest(String customerSK, String houseno, String address, String city, String pincode, String coordinates, String state, String landmark, String addresstype, String addressSK, String country, String district, String is_default) {
        this.CustomerSK = customerSK;
        this.houseno = houseno;
        this.address = address;
        this.city = city;
        this.pincode = pincode;
        this.coordinates = coordinates;
        this.state = state;
        this.landmark = landmark;
        this.addresstype = addresstype;
        this.AddressSK = addressSK;
        this.country = country;
        this.district = district;
        this.is_default = is_default;
    }
}
