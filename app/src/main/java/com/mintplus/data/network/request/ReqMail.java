package com.mintplus.data.network.request;

public class ReqMail {

    public String CustomerSK;
    public String Emailid;

    public ReqMail(){}

    public ReqMail(String customerSK, String emailid) {
        CustomerSK = customerSK;
        Emailid = emailid;
    }
}