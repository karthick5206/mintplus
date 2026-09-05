package com.mintplus.view.Checkout;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Color;
import android.graphics.PorterDuff;
import android.os.Bundle;
import android.text.TextUtils;
import android.util.Log;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.RelativeLayout;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.widget.AppCompatImageView;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.navigation.Navigation;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.cashfree.pg.CFPaymentService;
import com.google.gson.Gson;
import com.kaopiz.kprogresshud.KProgressHUD;
import com.mintplus.R;
import com.mintplus.data.network.request.OrderItem;
import com.mintplus.data.network.request.OrderRequest;
import com.mintplus.data.network.response.Payresponse;
import com.mintplus.data.network.response.ProductsList;
import com.mintplus.data.viewmodel.CheckoutViewModel;
import com.mintplus.database.MintDatabase;
import com.mintplus.di.modules.PreferenceManager;
import com.mintplus.di.utility.AppConstants;
import com.mintplus.di.utility.Utils;
import com.mintplus.view.Checkout.adapter.CheckoutAdapter;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import butterknife.BindView;
import butterknife.BindViews;
import butterknife.ButterKnife;
import butterknife.OnClick;
import dagger.hilt.android.AndroidEntryPoint;

@AndroidEntryPoint
public class FinalCheckoutFragment extends Fragment implements View.OnClickListener {

    @BindView(R.id.productsrecyclerview)
    RecyclerView mCartProductsView;
    @BindViews({R.id.proceedtopay, R.id.payableamount})
    List<AppCompatTextView> mAppcompatView;
    @BindView(R.id.parentlayout)
    RelativeLayout mParentLayout;
    @BindViews({R.id.tickicon, R.id.tickiconline})
    List<AppCompatImageView> mPayTypeImgView;
    @BindViews({R.id.cashlayout, R.id.onlinelayout})
    List<RelativeLayout> mPaymentLayouts;
    private MintDatabase mMintDatabase;
    private CheckoutAdapter mCheckoutAdapter;
    private List<ProductsList> mProductsList = new ArrayList<>();
    private KProgressHUD mKProgressHUD;
    private CheckoutViewModel mCheckoutViewModel;
    private String aTotalAmount = null, mOrderId, mCFToken, mAppId, mPayType, mMobileno, mEmailId, mPaymentStatus;
    int mReferralRewards = 0;
    private Receive_Chat_Message mReceiver;
    private View mView;
    private boolean isOrderInitiated=false;
    private String mAddressID = null, mCustomerSK = null, mCouponCOde;
    private int mPrefShowGst = 0, mPrefShowDelivery = 0, mCouponAmount = 0;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        if (mView == null) {
            mView = inflater.inflate(R.layout.fragment_finalcheckout, container, false);
            mCheckoutViewModel = new ViewModelProvider(this).get(CheckoutViewModel.class);
            ButterKnife.bind(this, mView);
        }
        if (mView != null) {
            return mView;
        }
        return null;
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        super.onViewCreated(view, savedInstanceState);
        if (view != null)
            Variableinit();
    }

    private void Variableinit() {
        mCustomerSK = PreferenceManager.getPrefInstance(getActivity()).getCustomerData().CustomerSK;
        mAddressID = PreferenceManager.getPrefInstance(getActivity()).getCustomeraddress().ID;
        mPrefShowGst = PreferenceManager.getPrefInstance(getActivity()).getShopConfigData().ShowGst;
        mPrefShowDelivery = PreferenceManager.getPrefInstance(getActivity()).getShopConfigData().ShowDelivery;
        mReferralRewards = getArguments().getInt("rewards", 0);
        mCouponAmount = getArguments().getInt("couponamount", 0);
        mCouponCOde = getArguments().getString("couponcode");
        mKProgressHUD = KProgressHUD.create(getActivity())
                .setStyle(KProgressHUD.Style.SPIN_INDETERMINATE)
                .setCancellable(true)
                .setAnimationSpeed(2)
                .setDimAmount(0.5f);
        mMintDatabase = MintDatabase.getInstance(getContext());
        LinearLayoutManager aLinearLayoutManager
                = new LinearLayoutManager(requireContext(), LinearLayoutManager.VERTICAL, false);
        mCartProductsView.setLayoutManager(aLinearLayoutManager);
        mProductsList = new ArrayList<>();
        mProductsList.addAll(mMintDatabase.mCartDao().getAllproducts());
        mCheckoutAdapter = new CheckoutAdapter(mProductsList);
        mCartProductsView.setAdapter(mCheckoutAdapter);

        if (mPrefShowGst == 0) {
            double aTotalPrice = Double.parseDouble(mMintDatabase.mCartDao().getSumofPrice());
            aTotalAmount = String.valueOf(aTotalPrice);
            double aRoundOff = Math.round(Float.parseFloat(aTotalAmount));
            if (mReferralRewards > 0) {
                aRoundOff = aRoundOff - mReferralRewards;
            }
            if (mCouponAmount > 0) {
                aRoundOff = aRoundOff - mCouponAmount;
            }
            mAppcompatView.get(1).setText("\u20b9" + String.format("%.02f", aRoundOff));
        } else {
            double aRoundOff=0.0;
            if (AppConstants.isOfferApplied) {
              aRoundOff= Double.parseDouble(getArguments().getString("payableamt"));
                aTotalAmount = String.valueOf(aRoundOff);
            }  else {
                double aTotalPrice = Double.parseDouble(mMintDatabase.mCartDao().getSumofPrice());
                double aGST = mMintDatabase.mCartDao().GetSumofGST();
                double aTotalDelivery = mMintDatabase.mCartDao().getDeliveryPrice();
                double aTotalPay = aGST + aTotalPrice + aTotalDelivery;
                aTotalAmount = String.valueOf(aTotalPay);
                aRoundOff = Math.round(Float.parseFloat(aTotalAmount));
                if (mReferralRewards > 0) {
                    aRoundOff = aRoundOff - mReferralRewards;
                }
                if (mCouponAmount > 0) {
                    aRoundOff = aRoundOff - mCouponAmount;
                }
            }

            mAppcompatView.get(1).setText("\u20b9" + String.format("%.02f", aRoundOff));
        }


        if (mReferralRewards != 0) {
            int aAmount = Math.round(Float.parseFloat(aTotalAmount));
            aAmount = aAmount - mReferralRewards;
            aTotalAmount = String.valueOf(aAmount);
        } else
            aTotalAmount = String.valueOf(Math.round(Float.parseFloat(aTotalAmount)));
        listforOrderData();
        listenforOrderTxID();
        mKProgressHUD.show();
        OrderRequest aRequest = new OrderRequest();
        OrderItem aOrderItem = new OrderItem();
        aOrderItem.venmasterID = mProductsList.get(0).venmasterID;
        ArrayList<OrderItem> aOrderListItem = new ArrayList<>();
        aOrderListItem.add(aOrderItem);
        aRequest.OrderItem = aOrderListItem;
        aRequest.amount = aTotalAmount;
        aRequest.customerPhone = PreferenceManager.getPrefInstance(getActivity()).getCustomerData().Mobile;
        aRequest.customerEmail = PreferenceManager.getPrefInstance(getActivity()).getCustomerData().Email;
        aRequest.cususerID = PreferenceManager.getPrefInstance(getActivity()).getCustomerData().CustomerSK;
       // Log.e("aRequest",new Gson().toJson(aRequest));
        mCheckoutViewModel.GetOrderDetails(aRequest);
        mPaymentLayouts.get(0).setOnClickListener(this);
        mPaymentLayouts.get(1).setOnClickListener(this);
        mPayTypeImgView.get(0).setColorFilter(Color.parseColor("#000000"), PorterDuff.Mode.SRC_ATOP);
        mPayTypeImgView.get(1).setColorFilter(Color.parseColor("#000000"), PorterDuff.Mode.SRC_ATOP);

    }

    private void listenforOrderTxID() {
        mCheckoutViewModel.OrderDtlsRespLiveData.observe(getViewLifecycleOwner(), orderDetailsResponse -> {
            if (Utils.isSuccess(orderDetailsResponse.ServerMsg)) {
                mKProgressHUD.dismiss();
                mOrderId = orderDetailsResponse.OrderID;
                mAppId = orderDetailsResponse.appId;
                mMobileno = orderDetailsResponse.Mobileno;
                mEmailId = orderDetailsResponse.EmailId;
                mCFToken = orderDetailsResponse.CashFreeToken.cftoken;
            } else
                mKProgressHUD.dismiss();
        });
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        if (mKProgressHUD != null) {
            mKProgressHUD.dismiss();
        }
    }

    private void listforOrderData() {
        mCheckoutViewModel.OrderrespLiveData.observe(getViewLifecycleOwner(), addressdata -> {
            if (Utils.isSuccess(addressdata.ServerMsg)) {
                isOrderInitiated=false;
                mKProgressHUD.dismiss();
                if (!mPaymentStatus.equalsIgnoreCase("Failed")) {
                    mMintDatabase.mCartDao().DeleteCartProduct();
                }
                Utils.ShowSnackbar(addressdata.ServerMsg.DisplayMsg, mParentLayout);
                AppConstants.mIsOrderSuccess = true;
                Navigation.findNavController(getView()).navigateUp();
            } else {
                mKProgressHUD.dismiss();
                Utils.ShowSnackbar(addressdata.ServerMsg.DisplayMsg, mParentLayout);
            }
        });
    }
    //Stage=TEST/PROD

    private void Paymentcheckout() {
        Map<String, String> dataToSend = new HashMap<>();
        dataToSend.put("appId", mAppId);
        dataToSend.put("orderId", mOrderId);
        dataToSend.put("orderCurrency", "INR");
        dataToSend.put("orderAmount", aTotalAmount);
        dataToSend.put("customerPhone", mMobileno);
        dataToSend.put("customerEmail", mEmailId);
        CFPaymentService.getCFPaymentServiceInstance().doPayment(getActivity(), dataToSend, mCFToken, "PROD", "#DB261F", "#FFFFFF", false);
    }

    private void PlaceOrderDetails(String aOrderId, String aPayType, String aPaymentStatus) {
        OrderRequest aRequest = new OrderRequest();
        ArrayList<OrderItem> aOrderListItem = new ArrayList<>();
        for (ProductsList aModel : mProductsList
        ) {
            OrderItem aOrderItem = new OrderItem();
            aOrderItem.productid = String.valueOf(aModel.ProductID);
            aOrderItem.productname = aModel.productname;
            aOrderItem.productlogo = aModel.productlogo;
            aOrderItem.vencategoryID = aModel.CategoryId;
            aOrderItem.venmasterID = aModel.venmasterID;
            aOrderItem.CGST = aModel.CGST;
            aOrderItem.SGST = aModel.SGST;
            aOrderItem.IGST = aModel.IGST;
            aOrderItem.units = aModel.SelectedQuantity;
            aOrderItem.DeliveryCost = aModel.DeliveryCost;
            aOrderItem.price = aModel.price;
            aOrderItem.mrp = aModel.mrp;
            aOrderItem.productoffer = aModel.productofferamt;

            aOrderListItem.add(aOrderItem);
        }
        double aOrderCost = Math.round(Float.parseFloat(aTotalAmount));
        if (mPrefShowGst == 0)
            aRequest.ShowGST = "0";
        else
            aRequest.ShowGST = "1";
        if (mPrefShowDelivery == 0)
            aRequest.ShowDelivery = "0";
        else
            aRequest.ShowDelivery = "1";
        aRequest.couponamount = String.valueOf(mCouponAmount);
        aRequest.couponcode = mCouponCOde;
        aRequest.GSTTotal = getArguments().getString("GST");
        aRequest.OrderItem = aOrderListItem;
        aRequest.cusaddressID = mAddressID;
        aRequest.cususerID = mCustomerSK;
        aRequest.paymentmode = aPayType;
        aRequest.orderamount = String.format("%.02f", aOrderCost);
        aRequest.Rewards = String.valueOf(mReferralRewards);
        aRequest.OrderID = aOrderId;
        aRequest.PaymentStatus = aPaymentStatus;
        mKProgressHUD.show();
         Log.e("request", new Gson().toJson(aRequest));
        mCheckoutViewModel.PostOrderDetails(aRequest);
    }

    @Override
    public void onResume() {
        super.onResume();
        try {
            IntentFilter intentFilter = new IntentFilter();
            intentFilter.addAction("com.mintplus.view.Checkout.FinalCheckoutFragment.Receive_Chat_Message");
            mReceiver = new Receive_Chat_Message();
            requireActivity().registerReceiver(mReceiver, intentFilter);
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    public class Receive_Chat_Message extends BroadcastReceiver {
        @Override
        public void onReceive(Context context, Intent intent) {
            Bundle data = intent.getExtras();
            Payresponse aDataModel = new Gson().fromJson(intent.getStringExtra("content"), Payresponse.class);
            if (data != null && !TextUtils.isEmpty(aDataModel.orderId)) {
               /* if (isAdded()) {
                    PaymentStatus aPaymentStatus =
                            PaymentStatus.newInstance(new Gson().toJson(aDataModel));
                    aPaymentStatus.show(getChildFragmentManager(),
                            "ActionBottomDialog");
                }*/
                if (!aDataModel.txStatus.equalsIgnoreCase("SUCCESS")) {
                    mPaymentStatus = "Failed";
                    PlaceOrderDetails(mOrderId, aDataModel.paymentMode, "Failed");
                } else {
                    mPaymentStatus = "Success";
                    PlaceOrderDetails(mOrderId, aDataModel.paymentMode, "Success");
                }
            }
        }
    }

    @OnClick({R.id.proceedtopay, R.id.tickicon, R.id.tickiconline, R.id.cashlayout, R.id.onlinelayout})
    public void onClick(View v) {
        switch (v.getId()) {
            case R.id.proceedtopay:
                if (TextUtils.isEmpty(mPayType)) {
                    Toast.makeText(getActivity(), "Please Select Preferred Payment type", Toast.LENGTH_SHORT).show();
                } else {
                    if (!isOrderInitiated) {
                        isOrderInitiated=true;
                        if (mPayType.equalsIgnoreCase("ONLINE")) {
                            Paymentcheckout();
                        } else {
                            mPaymentStatus = "Success";
                            PlaceOrderDetails(mOrderId, mPayType, "Success");
                        }
                    }
                }
                break;
            case R.id.tickicon:
            case R.id.cashlayout:
                mPayType = "COD";
                mPayTypeImgView.get(0).setColorFilter(Color.parseColor("#DB261F"), PorterDuff.Mode.SRC_ATOP);
                mPayTypeImgView.get(1).setColorFilter(Color.parseColor("#000000"), PorterDuff.Mode.SRC_ATOP);
                mAppcompatView.get(0).setText("ORDER NOW");
                break;
            case R.id.tickiconline:
            case R.id.onlinelayout:
                mPayType = "ONLINE";
                mPayTypeImgView.get(0).setColorFilter(Color.parseColor("#000000"), PorterDuff.Mode.SRC_ATOP);
                mPayTypeImgView.get(1).setColorFilter(Color.parseColor("#DB261F"), PorterDuff.Mode.SRC_ATOP);
                mAppcompatView.get(0).setText("MAKE PAYMENT");
                break;
        }
    }
}