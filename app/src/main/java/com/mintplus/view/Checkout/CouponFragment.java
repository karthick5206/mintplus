package com.mintplus.view.Checkout;

import android.graphics.Typeface;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextUtils;
import android.text.TextWatcher;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.widget.AppCompatEditText;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.navigation.Navigation;
import androidx.navigation.ui.NavigationUI;
import androidx.recyclerview.widget.RecyclerView;

import com.kaopiz.kprogresshud.KProgressHUD;
import com.mintplus.R;
import com.mintplus.data.network.request.CommonRequest;
import com.mintplus.data.network.response.CouponList;
import com.mintplus.data.network.response.UnCouponList;
import com.mintplus.data.viewmodel.HomeViewModel;
import com.mintplus.di.listeners.onCategoryClick;
import com.mintplus.di.modules.PreferenceManager;
import com.mintplus.di.utility.AppConstants;
import com.mintplus.di.utility.Utils;
import com.mintplus.view.Checkout.adapter.CouponAdapter;
import com.mintplus.view.Checkout.adapter.UnCouponAdapter;

import java.util.ArrayList;
import java.util.List;

import butterknife.BindView;
import butterknife.BindViews;
import butterknife.ButterKnife;
import dagger.hilt.android.AndroidEntryPoint;

@AndroidEntryPoint
public class CouponFragment extends Fragment implements onCategoryClick {

    private HomeViewModel mHomeViewModel;
    @BindView(R.id.searchedt)
    AppCompatEditText mCouponCodeEdt;
    @BindView(R.id.applybutton)
    AppCompatTextView mApplybtn;
    @BindView(R.id.couponofferslistview)
    RecyclerView mCouponsListview;
    @BindView(R.id.uncouponofferslistview)
    RecyclerView mUnCouponsListview;
    @BindViews({R.id.availablecoupons,R.id.unavailablecoupons})
    List<AppCompatTextView> mCouponsLabel;
    private KProgressHUD mKProgressHUD;
    private List<CouponList> mCouponList = new ArrayList<>();
    private List<UnCouponList> mUnCouponList = new ArrayList<>();

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View aView = inflater.inflate(R.layout.fragment_coupon, container, false);
        mHomeViewModel = new ViewModelProvider(this).get(HomeViewModel.class);
        ButterKnife.bind(this, aView);
        return aView;
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        super.onViewCreated(view, savedInstanceState);
        Variableinit();
    }

    private void Variableinit() {
        mKProgressHUD = KProgressHUD.create(getActivity())
                .setStyle(KProgressHUD.Style.SPIN_INDETERMINATE)
                .setCancellable(true)
                .setAnimationSpeed(2)
                .setDimAmount(0.5f);
        mCouponCodeEdt.addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {
            }

            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {
            }

            @Override
            public void afterTextChanged(Editable s) {
                if (!TextUtils.isEmpty(s.toString())) {
                    mApplybtn.setTextColor(getResources().getColor(R.color.colorAccent));
                    mApplybtn.setTypeface(Typeface.DEFAULT_BOLD);
                } else if (s.toString().length() == 0) {
                    mApplybtn.setTextColor(getResources().getColor(R.color.unselected));
                    mApplybtn.setTypeface(Typeface.DEFAULT);
                }
            }
        });
        mKProgressHUD.show();
        CommonRequest aRequest = new CommonRequest();
        aRequest.Type = "1";
        aRequest.CustomerSK = PreferenceManager.getPrefInstance(getContext()).getCustomerData().CustomerSK;
        aRequest.orderamount = getArguments().getString("amount");
        mHomeViewModel.getCouponsList(aRequest);
        LoadCoupons();
    }

    private void LoadCoupons() {
        mHomeViewModel.mCouponsLiveData.observe(getViewLifecycleOwner(), couponResponse -> {
            if (Utils.isSuccess(couponResponse.ServerMsg)) {
                mKProgressHUD.dismiss();
                if (couponResponse.Type.equalsIgnoreCase("1")) {
                    mCouponList = couponResponse.CouponList;
                    if (mCouponList.size()==0) {
                        mCouponsLabel.get(0).setVisibility(View.GONE);
                    }
                    if (couponResponse.UnCouponList.size()==0) {
                        mCouponsLabel.get(1).setVisibility(View.GONE);
                    }
                    mCouponsListview.setAdapter(new CouponAdapter(couponResponse.CouponList, CouponFragment.this));
                    ArrayList<String> aIDCoupon=new ArrayList<>();
                    for (CouponList aModel:couponResponse.CouponList){
                        aIDCoupon.add(aModel.ID);
                    }

                    for (UnCouponList aModel:couponResponse.UnCouponList
                         ) {
                        if (!aIDCoupon.contains(aModel.ID)) {
                            mUnCouponList.add(aModel);
                        }
                    }

                    mUnCouponsListview.setAdapter(new UnCouponAdapter(mUnCouponList, CouponFragment.this));


                } else if (couponResponse.Type.equalsIgnoreCase("2")) {
                    AppConstants.isOfferApplied = true;
                    AppConstants.mOfferCode=couponResponse.CouponList.get(0).OfferCode;
                    AppConstants.mOfferAmount = Integer.parseInt(couponResponse.CouponList.get(0).OfferAmount);
                    Utils.ShowSnackbar(couponResponse.ServerMsg.DisplayMsg, getView());
                    Navigation.findNavController(getView()).navigateUp();
                } else {
                    AppConstants.isOfferApplied = false;
                    Utils.ShowSnackbar(couponResponse.ServerMsg.DisplayMsg, getView());
                }
            } else {
                mKProgressHUD.dismiss();
                Utils.ShowSnackbar(couponResponse.ServerMsg.DisplayMsg, getView());
            }
        });
    }

    @Override
    public void onCategoryClick(int aPosition) {
        mKProgressHUD.show();
        CommonRequest aRequest = new CommonRequest();
        aRequest.Type = "2";
        aRequest.couponcode = mCouponList.get(aPosition).OfferCode;
        mHomeViewModel.getCouponsList(aRequest);
    }
}