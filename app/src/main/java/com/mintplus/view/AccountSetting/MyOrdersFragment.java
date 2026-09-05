package com.mintplus.view.AccountSetting;

import android.app.Dialog;
import android.graphics.drawable.ColorDrawable;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.RelativeLayout;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.recyclerview.widget.RecyclerView;

import com.google.gson.Gson;
import com.kaopiz.kprogresshud.KProgressHUD;
import com.mintplus.R;
import com.mintplus.data.network.request.AddressRequest;
import com.mintplus.data.network.request.OrderRequest;
import com.mintplus.data.network.response.OrdersResponse;
import com.mintplus.data.viewmodel.AccountViewModel;
import com.mintplus.di.listeners.onTopsellingClick;
import com.mintplus.di.modules.PreferenceManager;
import com.mintplus.di.utility.Utils;
import com.mintplus.view.AccountSetting.adapter.OrderListAdapter;

import java.util.ArrayList;

import butterknife.BindView;
import butterknife.ButterKnife;
import dagger.hilt.android.AndroidEntryPoint;


@AndroidEntryPoint
public class MyOrdersFragment extends Fragment implements onTopsellingClick {

    @BindView(R.id.ordersyrecyclerview)
    RecyclerView mOrderListview;

    @BindView(R.id.parentlayout)
    RelativeLayout mParentLayout;
    private ArrayList<OrdersResponse.OrderList> mOrderList = new ArrayList<>();
    private KProgressHUD mKProgressHUD;
    private AccountViewModel mAccountViewModel;
    private OrdersResponse mOrdersResponse;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View aView = inflater.inflate(R.layout.fragment_categorylist, container, false);
        mAccountViewModel = new ViewModelProvider(this).get(AccountViewModel.class);
        ButterKnife.bind(this, aView);
        return aView;
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        super.onViewCreated(view, savedInstanceState);
        variableinit();
    }

    private void variableinit() {
        mKProgressHUD = KProgressHUD.create(getActivity())
                .setStyle(KProgressHUD.Style.SPIN_INDETERMINATE)
                .setCancellable(true)
                .setAnimationSpeed(2)
                .setDimAmount(0.5f);

        LoadapiCall();
    }

    private void LoadapiCall() {
        mKProgressHUD.show();
        mAccountViewModel.GetAllOrders(new AddressRequest(PreferenceManager.getPrefInstance(getActivity()).getCustomerData().CustomerSK));
        ListenforAllOrdersData();
    }

    private void ListenforAllOrdersData() {
        mAccountViewModel.AllOrderdsLiveData.observe(getViewLifecycleOwner(), ordersResponse -> {
            mOrdersResponse=ordersResponse;
            if (ordersResponse != null) {
                mKProgressHUD.dismiss();
                if (ordersResponse.OrderList!=null) {
                    if (ordersResponse.OrderList.size() > 0) {
                        mOrderList = ordersResponse.OrderList;
                        mOrderListview.setAdapter(new OrderListAdapter(mOrderList, MyOrdersFragment.this));
                    }
                }
            }
        });
    }

    @Override
    public void onTopsellingClick(int aPosition, int aType, int aQuantity) {
        if (aType==0) {
            ShowOrderDetails aAddAddressFragment =
                    ShowOrderDetails.newInstance(new Gson().toJson(mOrdersResponse),aPosition);
            aAddAddressFragment.show(getChildFragmentManager(),
                    "ActionBottomDialog");
        } else if (aType==1){
            Dialog aDialog=new Dialog(getActivity());
            aDialog.setContentView(R.layout.dialog_ordercancel);
            AppCompatTextView aOrderContent=aDialog.findViewById(R.id.tvSubTitle);
            AppCompatTextView aCancel=aDialog.findViewById(R.id.tvCancel);
            AppCompatTextView aOK=aDialog.findViewById(R.id.tvGenerate);
            aOrderContent.setText("Do you want to cancel this Order ID: "+mOrderList.get(aPosition).OrderID);
            aDialog.getWindow().setBackgroundDrawable(new ColorDrawable(android.graphics.Color.TRANSPARENT));
            aDialog.show();
            aCancel.setOnClickListener(v -> aDialog.dismiss());
            aOK.setOnClickListener(v -> {
                aDialog.dismiss();
                mKProgressHUD.show();
                OrderRequest aRequest=new OrderRequest();
                aRequest.OrderID=mOrderList.get(aPosition).OrderID;
                mAccountViewModel.ChangeOrderStatus(aRequest);
                ListenforOrdersStatusData();
            });

        }

    }

    private void ListenforOrdersStatusData() {
    mAccountViewModel.OrderStatusLiveData.observe(getViewLifecycleOwner(),orderstatus->{
        if (Utils.isSuccess(orderstatus.ServerMsg)) {
            LoadapiCall();
            Utils.ShowSnackbar(orderstatus.ServerMsg.DisplayMsg, mParentLayout);
        }
    });
    }
}
