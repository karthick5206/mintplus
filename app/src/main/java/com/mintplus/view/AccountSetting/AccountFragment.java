package com.mintplus.view.AccountSetting;

import android.graphics.Color;
import android.graphics.PorterDuff;
import android.os.Bundle;
import android.text.TextUtils;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.widget.AppCompatImageView;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.navigation.Navigation;
import androidx.recyclerview.widget.RecyclerView;

import com.bumptech.glide.Glide;
import com.mintplus.BuildConfig;
import com.mintplus.R;
import com.mintplus.data.network.response.AccountMenuResponse;
import com.mintplus.data.viewmodel.AccountViewModel;
import com.mintplus.di.listeners.onCategoryClick;
import com.mintplus.di.modules.PreferenceManager;
import com.mintplus.di.utility.AppConstants;
import com.mintplus.di.utility.Utils;
import com.mintplus.view.AccountSetting.adapter.AccountmenuAdapter;

import java.util.ArrayList;
import java.util.List;

import butterknife.BindView;
import butterknife.BindViews;
import butterknife.ButterKnife;
import butterknife.OnClick;
import dagger.hilt.android.AndroidEntryPoint;
import de.hdodenhof.circleimageview.CircleImageView;

@AndroidEntryPoint
public class AccountFragment extends Fragment implements onCategoryClick, View.OnClickListener {

    @BindView(R.id.profilelogo)
    CircleImageView mProfileLogo;
    @BindView(R.id.menulist)
    RecyclerView mAccountMenuListview;
    @BindView(R.id.parentlayout)
    LinearLayout mParentLayout;
    @BindViews({R.id.profilename, R.id.mobileno, R.id.viewtitle, R.id.orderplaced, R.id.transit, R.id.delivery, R.id.delivered, R.id.myorderstitle})
    List<AppCompatTextView> mCompatView;
    @BindViews({R.id.orderplacedicon, R.id.transiticon, R.id.deliveryicon, R.id.deliveredicon})
    List<AppCompatImageView> mStatusIcons;

    private AccountViewModel mAccountViewModel;
    private ArrayList<AccountMenuResponse.AccountMenus> mAccountMenusList = new ArrayList<>();

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View aView = inflater.inflate(R.layout.fragment_account, container, false);
        mAccountViewModel = new ViewModelProvider(this).get(AccountViewModel.class);
        ButterKnife.bind(this, aView);
        return aView;
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        super.onViewCreated(view, savedInstanceState);
        Variableinit();
    }

    private void Variableinit() {
        mProfileLogo.setOnClickListener(this);
        mCompatView.get(2).setTextColor(Color.parseColor("#0382C7"));
        mCompatView.get(0).setText(PreferenceManager.getPrefInstance(getActivity()).getCustomerData().Name);
        mCompatView.get(1).setText(PreferenceManager.getPrefInstance(getActivity()).getCustomerData().Mobile);
        if (!Utils.isEmpty(PreferenceManager.getPrefInstance(getActivity()).getCustomerData().Profile_image)) {
            Glide.with(getView()).load(BuildConfig.BASE_URL + PreferenceManager.getPrefInstance(getActivity()).getCustomerData().Profile_image).into(mProfileLogo);
        } else {
            Glide.with(getView()).load(R.drawable.noprofile).into(mProfileLogo);
        }

        if (PreferenceManager.getPrefInstance(getActivity()).getOrderStatusData() == null) {
            mCompatView.get(7).setVisibility(View.GONE);
            mCompatView.get(2).setVisibility(View.GONE);
        } else {
            if (!TextUtils.isEmpty(PreferenceManager.getPrefInstance(getActivity()).getOrderStatusData().OrderId)) {
                mCompatView.get(7).setVisibility(View.VISIBLE);
                mCompatView.get(2).setVisibility(View.VISIBLE);
                mCompatView.get(7).setText("Order ID");
                mCompatView.get(2).setText(PreferenceManager.getPrefInstance(getActivity()).getOrderStatusData().OrderId);
            } else {
                mCompatView.get(7).setVisibility(View.GONE);
                mCompatView.get(2).setVisibility(View.GONE);
            }

        }

        if (PreferenceManager.getPrefInstance(getActivity()).getOrderStatusData().OrderStatusCount == 0) {
            setIconTints(mStatusIcons.get(0), mCompatView.get(3), false);
            setIconTints(mStatusIcons.get(1), mCompatView.get(4), false);
            setIconTints(mStatusIcons.get(2), mCompatView.get(5), false);
            setIconTints(mStatusIcons.get(3), mCompatView.get(6), false);
        } else {
            if (PreferenceManager.getPrefInstance(getActivity()).getOrderStatusData().Status.equalsIgnoreCase("ORDPL")) {
                setIconTints(mStatusIcons.get(0), mCompatView.get(3), true);
                setIconTints(mStatusIcons.get(1), mCompatView.get(4), false);
                setIconTints(mStatusIcons.get(2), mCompatView.get(5), false);
                setIconTints(mStatusIcons.get(3), mCompatView.get(6), false);
            } else if (PreferenceManager.getPrefInstance(getActivity()).getOrderStatusData().Status.equalsIgnoreCase("ORDTRA")) {
                setIconTints(mStatusIcons.get(0), mCompatView.get(3), false);
                setIconTints(mStatusIcons.get(1), mCompatView.get(4), true);
                setIconTints(mStatusIcons.get(2), mCompatView.get(5), false);
                setIconTints(mStatusIcons.get(3), mCompatView.get(6), false);
            } else if (PreferenceManager.getPrefInstance(getActivity()).getOrderStatusData().Status.equalsIgnoreCase("ORDDE")) {
                setIconTints(mStatusIcons.get(0), mCompatView.get(3), false);
                setIconTints(mStatusIcons.get(1), mCompatView.get(4), false);
                setIconTints(mStatusIcons.get(2), mCompatView.get(5), true);
                setIconTints(mStatusIcons.get(3), mCompatView.get(6), false);
            } else if (PreferenceManager.getPrefInstance(getActivity()).getOrderStatusData().Status.equalsIgnoreCase("ORDCL")) {
                setIconTints(mStatusIcons.get(0), mCompatView.get(3), false);
                setIconTints(mStatusIcons.get(1), mCompatView.get(4), false);
                setIconTints(mStatusIcons.get(2), mCompatView.get(5), false);
                setIconTints(mStatusIcons.get(3), mCompatView.get(6), true);
            }
        }

        mAccountViewModel.getAccountMenus();
        listenFordata();
    }

    private void setIconTints(AppCompatImageView aIcon, AppCompatTextView aLabel, boolean isTint) {
        if (isTint) {
            aLabel.setTextColor(Color.parseColor("#0382C7"));
            aIcon.setColorFilter(Color.parseColor("#DB261F"), PorterDuff.Mode.SRC_ATOP);
        } else {
            aIcon.setColorFilter(Color.parseColor("#969393"), PorterDuff.Mode.SRC_ATOP);
            aLabel.setTextColor(Color.parseColor("#969393"));
        }
    }

    private void listenFordata() {
        mAccountViewModel.AccountmenuLiveData.observe(getViewLifecycleOwner(), accountmenus -> {
            if (Utils.isSuccess(accountmenus.ServerMsg)) {
                mAccountMenusList = new ArrayList<>();
                mAccountMenusList.addAll(accountmenus.AccountMenus);
                AccountmenuAdapter aAccountmenuAdapter = new AccountmenuAdapter(mAccountMenusList, AccountFragment.this);
                mAccountMenuListview.setAdapter(aAccountmenuAdapter);
            }
        });
    }

    @Override
    public void onCategoryClick(int aPosition) {
        if (mAccountMenusList.get(aPosition).menucode.equalsIgnoreCase("FAV")) {
            if (AppConstants.mFavouritesID.size() > 0) {
                Navigation.findNavController(getView()).navigate(R.id.action_AccountFragment_to_WishListFragment);
            } else {
                Utils.ShowSnackbar(getString(R.string.nowishlist), mParentLayout);
            }
        } else if (mAccountMenusList.get(aPosition).menucode.equalsIgnoreCase("SHA")) {
            Navigation.findNavController(getView()).navigate(R.id.action_AccountFragment_to_ShippingAddressFragment);
        } else if (mAccountMenusList.get(aPosition).menucode.equalsIgnoreCase("HAS")) {
            Navigation.findNavController(getView()).navigate(R.id.action_AccountFragment_to_helpSupportFragment);
        } else if (mAccountMenusList.get(aPosition).menucode.equalsIgnoreCase("LOG")) {
            AppConstants.mFavouritesID.clear();
            PreferenceManager.getPrefInstance(getActivity()).saveLoggedUser(false);
            PreferenceManager.getPrefInstance(getActivity()).saveCustomerData(null);
            PreferenceManager.getPrefInstance(getActivity()).saveCustomeraddress(null);
            Navigation.findNavController(getView()).navigate(R.id.action_AccountFragment_to_splashFragment);
        } else if (mAccountMenusList.get(aPosition).menucode.equalsIgnoreCase("INVF")) {
            Navigation.findNavController(getView()).navigate(R.id.action_AccountFragment_to_ReferFriendFragment);
        }
    }

    @OnClick(R.id.viewtitle)
    public void onClick(View v) {
        if (v.getId() == R.id.profilelogo)
            Navigation.findNavController(getView()).navigate(R.id.action_AccountFragment_to_manageProfileFragment);
        else
            Navigation.findNavController(getView()).navigate(R.id.action_AccountFragment_to_MyOrdersFragment);
    }
}