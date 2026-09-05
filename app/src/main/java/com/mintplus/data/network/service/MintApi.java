package com.mintplus.data.network.service;

import com.mintplus.data.network.request.AddressRequest;
import com.mintplus.data.network.request.CommonRequest;
import com.mintplus.data.network.request.LoginRequest;
import com.mintplus.data.network.request.OTPRequest;
import com.mintplus.data.network.request.OrderRequest;
import com.mintplus.data.network.request.SignupRequest;
import com.mintplus.data.network.response.AccountMenuResponse;
import com.mintplus.data.network.response.AddressResponse;
import com.mintplus.data.network.response.AllCategoryResponse;
import com.mintplus.data.network.response.AllProductsResponse;
import com.mintplus.data.network.response.LoginResponse;
import com.mintplus.data.network.response.OTPResponse;
import com.mintplus.data.network.response.OrderDetailsResponse;
import com.mintplus.data.network.response.OrdersResponse;
import com.mintplus.data.network.response.ProductsListResponse;
import com.mintplus.data.network.response.SignupResponse;

import io.reactivex.rxjava3.core.Observable;
import retrofit2.http.Body;
import retrofit2.http.DELETE;
import retrofit2.http.GET;
import retrofit2.http.POST;
import retrofit2.http.Query;

public interface MintApi {

    @POST(LOGINVALIDATION)
    Observable<LoginResponse> Loginvalidation(@Body LoginRequest aRequest);

    @POST(CATEGORYLIST)
    Observable<AllCategoryResponse> GetAllCategoryList(@Body CommonRequest aRequest);

    @POST(TOPSELLINGPRODUCTS)
    Observable<AllProductsResponse> GetTopSellingProducts(@Body CommonRequest aRequest);

    @GET(PRODUCTSLISTDATA)
    Observable<ProductsListResponse> GetListOfProducts();

    @POST(MANAGESHIPPINGADDRESS)
    Observable<AddressResponse> ManageShippingAddress(@Body AddressRequest aRequest);

//    @POST(DELETESHIPPINGADDRESS)
//    Observable<AddressResponse> DeleteShippingAddress(@Body AddressRequest aRequest);

    @GET(DELETESHIPPINGADDRESS)
    Observable<AddressResponse> DeleteShippingAddress(@Query("CustomerSK") String CustomerSK,@Query("AddressSK") String AddressSK);

    @POST(GETSHIPPINGADDRESS)
    Observable<AddressResponse> GetShippingAddress(@Body AddressRequest aRequest);

    @POST(REGISTRATION)
    Observable<SignupResponse> UserRegistration(@Body SignupRequest aRequest);

    @GET(ALLACCOUNTMENUS)
    Observable<AccountMenuResponse> GetAllAccountMenus();

    @POST(GETORDERDTLS)
    Observable<OrderDetailsResponse> GetOrderDetails(@Body OrderRequest aRequest);

    @POST(OTPVALIDATION)
    Observable<OTPResponse> OTPVerification(@Body OTPRequest aRequest);

    @POST(CREATEORDER)
    Observable<LoginResponse> PostOrder(@Body OrderRequest aRequest);

    @POST(ORDERSTATUS)
    Observable<LoginResponse> ChangeOrderStatus(@Body OrderRequest aRequest);

    @POST(GETALLCUSTOMERORDERS)
    Observable<OrdersResponse> GetAllOrders(@Body AddressRequest aRequest);

    @POST(INVITEREFERRALS)
    Observable<LoginResponse> InviteReferrals(@Body CommonRequest aRequest);

    @POST(REWARDPOINTS)
    Observable<LoginResponse> GetReferralPoints(@Body CommonRequest aRequest);

    @POST(AppVersion)
    Observable<LoginResponse> GetAppVersions(@Body CommonRequest aRequest);

    @POST(CHECKOFFERCODE)
    Observable<LoginResponse> CheckCouponOffers(@Body CommonRequest aRequest);


    String LOGINVALIDATION = "LoginValidation";
    String CATEGORYLIST = "GetAllCategoryList";
    String TOPSELLINGPRODUCTS = "TopSellingProducts";
    String ALLACCOUNTMENUS = "AllAccountmenus";
    String MANAGESHIPPINGADDRESS = "AddShippingAddress";
    String DELETESHIPPINGADDRESS = "DeleteShippingAddress";
    String GETSHIPPINGADDRESS = "GetShippingAddress";
    String REGISTRATION = "Registration";
    String OTPVALIDATION = "OTPvalidation";
    String CREATEORDER = "CreateOrder";
    String ORDERSTATUS = "OrderStatus";
    String GETALLCUSTOMERORDERS = "GetAllCustomerOrders";
    String INVITEREFERRALS = "InviteReferrals";
    String REWARDPOINTS = "Rewardpoints";
    String GETORDERDTLS = "GetOrderDtls";
    String AppVersion = "GetAppVersion";
    String PRODUCTSLISTDATA = "GetAllProducts";
    String CHECKOFFERCODE="CheckOfferCode";
}
