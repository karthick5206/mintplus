package com.mintplus.view;

import android.content.Intent;
import android.location.Address;
import android.location.Geocoder;
import android.os.Build;
import android.os.Bundle;
import android.os.PersistableBundle;
import android.text.TextUtils;
import android.util.Log;
import android.view.View;
import android.widget.RelativeLayout;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.appcompat.widget.AppCompatImageView;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.fragment.app.Fragment;
import androidx.fragment.app.FragmentActivity;
import androidx.navigation.NavController;
import androidx.navigation.fragment.NavHostFragment;

import com.google.gson.Gson;

import com.luseen.spacenavigation.SpaceItem;
import com.luseen.spacenavigation.SpaceNavigationView;
import com.luseen.spacenavigation.SpaceOnClickListener;
import com.mintplus.R;
import com.mintplus.data.network.response.Payresponse;
import com.mintplus.database.MintDatabase;
import com.mintplus.di.modules.PreferenceManager;
import com.mintplus.di.utility.LocationLiveData;
import com.mintplus.di.utility.Utils;
import com.mintplus.view.Checkout.ChangeAddressBotomsheet;
import com.mintplus.view.Checkout.PaymentStatus;

import java.io.IOException;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

import butterknife.BindView;
import butterknife.ButterKnife;
import butterknife.OnClick;
import dagger.hilt.android.AndroidEntryPoint;

@AndroidEntryPoint
public class  MainActivity extends FragmentActivity implements View.OnClickListener {
    private int mCount = 0;

    @BindView(R.id.parenalayout)
    RelativeLayout mParentLayout;
    @BindView(R.id.space)
    SpaceNavigationView mSpaceNavigationView;
    @BindView(R.id.appbarLayout)
    RelativeLayout mAppBarLayout;
    @BindView(R.id.toolbarlayout)
    RelativeLayout mToolbarLayout;
    @BindView(R.id.toolbartitle)
    AppCompatTextView mToolbarTitle;
    @BindView(R.id.backbutton)
    AppCompatImageView mBackbutton;
    @BindView(R.id.addressdetails)
    AppCompatTextView mAddressDetail;
    NavHostFragment mNavHostFragment;
    NavController mNavController;
    private MintDatabase mMintDatabase;

    private boolean isLoading = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        Variableinit(savedInstanceState);
    }

    private void Variableinit(Bundle savedInstanceState) {
        mMintDatabase = MintDatabase.getInstance(getBaseContext());
        getWindow().setStatusBarColor(getResources().getColor(R.color.colorprimarydark));
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
        }
        ButterKnife.bind(this);
        mNavHostFragment = (NavHostFragment) getSupportFragmentManager().findFragmentById(R.id.framecontainerview);
        assert mNavHostFragment != null;
        mNavController = mNavHostFragment.getNavController();
        mNavController.addOnDestinationChangedListener((controller, destination, arguments) -> {
            if (destination.getId() == R.id.splashFragment || destination.getId() == R.id.SigninFragment) {
                UpdateLayout(false, false, false, null);
            } else if (destination.getId() == R.id.HomeFragment || destination.getId() == R.id.SearchFragment || destination.getId() == R.id.MyOrdersFragment || destination.getId() == R.id.AccountFragment) {
                if (PreferenceManager.getPrefInstance(getApplicationContext()).getCustomeraddress() != null) {
                    if (!Utils.isEmpty(PreferenceManager.getPrefInstance(getApplicationContext()).getCustomeraddress().address))
                        mAddressDetail.setText(PreferenceManager.getPrefInstance(getApplicationContext()).getCustomeraddress().houseno + "," + PreferenceManager.getPrefInstance(getApplicationContext()).getCustomeraddress().address);
                    else
                        mAddressDetail.setText(PreferenceManager.getPrefInstance(getApplicationContext()).getCustomeraddress().houseno + "," + PreferenceManager.getPrefInstance(getApplicationContext()).getCustomeraddress().city);
                } else {
                    LocationLiveData aLocationLiveData = new LocationLiveData(MainActivity.this);
                    aLocationLiveData.observe(MainActivity.this, location -> {
                        double aLatitude = location.getLatitude();
                        double aLongitude = location.getLongitude();
                        Geocoder geocoder;
                        if (!isLoading) {
                            isLoading = true;
                            try {
                                List<Address> addresses;
                                geocoder = new Geocoder(this, Locale.getDefault());
                                addresses = geocoder.getFromLocation(aLatitude, aLongitude, 1); // Here 1 represent max location result to returned, by documents it recommended 1 to 5
                                String address = addresses.get(0).getAddressLine(0); // If any additional address line present than only, check with max available address lines by getMaxAddressLineIndex()
                                String city = addresses.get(0).getLocality();
                                String state = addresses.get(0).getAdminArea();
                                String country = addresses.get(0).getCountryName();
                                String postalCode = addresses.get(0).getPostalCode();
                                String knownName = addresses.get(0).getFeatureName();
                               /* address = address.replace(state, "");
                                address = address.replace(postalCode, "");
                                address = address.replace(country, "");
                                if (address.contains(",,")) {
                                    address = address.replace(",,", ",");
                                } else {
                                    address.replace(" ,", " ");
                                }*/
                                mAddressDetail.setText(city);
                            } catch (IOException e) {
                                e.printStackTrace();
                            }
                            aLocationLiveData.removeObservers(this);
                        }
                    });
                }
                UpdateLayout(false, true, true, null);
            } /*else if (destination.getId() == R.id.SearchFragment || destination.getId() == R.id.MyOrdersFragment || destination.getId() == R.id.AccountFragment) {
                UpdateLayout(false, false, true, null);
            }*/ else if (destination.getId() == R.id.CheckoutFragment || destination.getId() == R.id.ExploreProducts || destination.getId() == R.id.CategoryListFragment
                    || destination.getId() == R.id.ProductDetailFragment || destination.getId() == R.id.WishListFragment || destination.getId() == R.id.ShippingAddressFragment
                    || destination.getId() == R.id.FinalCheckoutFragment || destination.getId() == R.id.ReferFriendFragment || destination.getId() == R.id.HelpSupportFragment
                    || destination.getId() == R.id.HelpContentFragment || destination.getId() == R.id.CouponFragment || destination.getId() == R.id.manageProfileFragment) {
                if (destination.getId() == R.id.CheckoutFragment)
                    UpdateLayout(true, false, false, getString(R.string.label_checkout));
                else if (destination.getId() == R.id.ExploreProducts)
                    UpdateLayout(true, false, false, arguments.getString("CategoryName"));
                else if (destination.getId() == R.id.ProductDetailFragment)
                    UpdateLayout(true, false, false, arguments.getString("type"));
                else if (destination.getId() == R.id.CategoryListFragment)
                    UpdateLayout(true, false, false, getString(R.string.label_allcategory));
                else if (destination.getId() == R.id.WishListFragment)
                    UpdateLayout(true, false, false, getString(R.string.myfav));
                else if (destination.getId() == R.id.ShippingAddressFragment)
                    UpdateLayout(true, false, false, getString(R.string.savedaddre));
                else if (destination.getId() == R.id.FinalCheckoutFragment)
                    UpdateLayout(false, false, false, getString(R.string.savedaddre));
                else if (destination.getId() == R.id.MyOrdersFragment)
                    UpdateLayout(true, false, false, getString(R.string.label_myorders));
                else if (destination.getId() == R.id.ReferFriendFragment)
                    UpdateLayout(true, false, false, getString(R.string.invite_friends));
                else if (destination.getId() == R.id.HelpSupportFragment)
                    UpdateLayout(true, false, false, getString(R.string.helpsupport));
                else if (destination.getId() == R.id.CouponFragment)
                    UpdateLayout(true, false, false, getString(R.string.coupontitle));
                else if (destination.getId() == R.id.HelpContentFragment)
                    UpdateLayout(true, false, false, arguments.getString("content"));
                else if (destination.getId() == R.id.manageProfileFragment)
                    UpdateLayout(true, false, false, getString(R.string.manageprofile));
            }
        });
        mSpaceNavigationView.initWithSaveInstanceState(savedInstanceState);

        mSpaceNavigationView.addSpaceItem(new SpaceItem("", R.drawable.ic_home));
        mSpaceNavigationView.addSpaceItem(new SpaceItem("", R.drawable.ic_search));
        mSpaceNavigationView.addSpaceItem(new SpaceItem("", R.drawable.ic_order));
        mSpaceNavigationView.addSpaceItem(new SpaceItem("", R.drawable.ic_person));
        mSpaceNavigationView.shouldShowFullBadgeText(true);
        mSpaceNavigationView.setCentreButtonIconColorFilterEnabled(true);
        mSpaceNavigationView.setCentreButtonIcon(R.drawable.ic_shopping_cart_);
        mSpaceNavigationView.setCentreButtonColor(getResources().getColor(R.color.purple_500));
        mSpaceNavigationView.setSpaceOnClickListener(new SpaceOnClickListener() {
            @Override
            public void onCentreButtonClick() {
                if (mMintDatabase.mCartDao().HomegetCartCount() == 0)
                    Toast.makeText(MainActivity.this, "Your Cart is empty!", Toast.LENGTH_SHORT).show();
                else {
                    if (mNavController.getCurrentDestination().getId() == R.id.HomeFragment) {
                        mNavController.navigate(R.id.action_HomeFragment_to_CheckoutFragment);
                    } else if (mNavController.getCurrentDestination().getId() == R.id.SearchFragment) {
                        mNavController.navigate(R.id.action_SearchFragment_to_CheckoutFragment);
                    } else if (mNavController.getCurrentDestination().getId() == R.id.MyOrdersFragment) {
                        mNavController.navigate(R.id.action_MyOrdersFragment_to_CheckoutFragment);
                    } else if (mNavController.getCurrentDestination().getId() == R.id.AccountFragment) {
                        mNavController.navigate(R.id.action_AccountFragment_to_CheckoutFragment);
                    }
                }
            }

            @Override
            public void onItemClick(int itemIndex, String itemName) {
                mCount = 0;
                NavigatetoView(itemIndex);
            }

            @Override
            public void onItemReselected(int itemIndex, String itemName) {

            }
        });
        AppCompatImageView aNotifyIcon = findViewById(R.id.notificationicon);
        aNotifyIcon.setOnClickListener(this);
    }

    private void UpdateLayout(boolean isToolbar, boolean isAppbar, boolean isSpacebar, String aTooltitle) {
        if (isToolbar) {
            mToolbarLayout.setVisibility(View.VISIBLE);
            mToolbarTitle.setText(aTooltitle);
        } else
            mToolbarLayout.setVisibility(View.GONE);
        if (isAppbar)
            mAppBarLayout.setVisibility(View.VISIBLE);
        else
            mAppBarLayout.setVisibility(View.GONE);
        if (isSpacebar)
            mSpaceNavigationView.setVisibility(View.VISIBLE);
        else
            mSpaceNavigationView.setVisibility(View.GONE);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        Bundle bundle = data.getExtras();
        Payresponse aPayModel=new Payresponse();
        aPayModel.orderId=bundle.getString("orderId");
        aPayModel.orderAmount=bundle.getString("orderAmount");
        aPayModel.paymentMode=bundle.getString("paymentMode");
        aPayModel.referenceId=bundle.getString("referenceId");
        aPayModel.signature=bundle.getString("signature");
        aPayModel.txTime=bundle.getString("txTime");
        aPayModel.txStatus=bundle.getString("txStatus");
        Intent aIntent = new Intent();
        aIntent.setAction("com.mintplus.view.Checkout.FinalCheckoutFragment.Receive_Chat_Message");
        aIntent.putExtra("content",new Gson().toJson(aPayModel));
        sendBroadcast(aIntent);
    }

    private void NavigatetoView(int aViewPos) {
        switch (aViewPos) {
            case 0:
                mNavController.navigate(R.id.HomeFragment);
                break;
            default:
            case 1:
                mNavController.navigate(R.id.SearchFragment);
                break;
            case 2:
                mNavController.navigate(R.id.MyOrdersFragment);
                break;
            case 3:
                mNavController.navigate(R.id.AccountFragment);
                break;
            case 4:

                break;
            case 5:

                break;
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (PreferenceManager.getPrefInstance(getApplicationContext()).getCustomeraddress() != null) {
            mAddressDetail.setText(PreferenceManager.getPrefInstance(getApplicationContext()).getCustomeraddress().houseno + "," + PreferenceManager.getPrefInstance(getApplicationContext()).getCustomeraddress().address);
        }
    }

    @Override
    public void onBackPressed() {
        switch (Objects.requireNonNull(mNavController.getCurrentDestination()).getId()) {
            case R.id.HomeFragment:
            case R.id.SearchFragment:
            case R.id.DealsFragment:
            case R.id.AccountFragment:
            case R.id.SigninFragment:
            case R.id.SignupFragment:
                if (mCount == 0) {
                    mCount = 1;
                    Utils.ShowSnackbar(getString(R.string.backmsg), mParentLayout);
                } else if (mCount == 1) {
                    finish();
                }
                break;
            case R.id.CheckoutFragment:
            case R.id.ExploreProducts:
            case R.id.CategoryListFragment:
            case R.id.ProductDetailFragment:
            case R.id.WishListFragment:
            case R.id.ShippingAddressFragment:
            case R.id.FinalCheckoutFragment:
            case R.id.ReferFriendFragment:
            case R.id.HelpSupportFragment:
            case R.id.HelpContentFragment:
            case R.id.CouponFragment:
            case R.id.manageProfileFragment:
                mNavController.navigateUp();
                break;
        }
    }

    @Override
    public void onSaveInstanceState(@NonNull Bundle outState, @NonNull PersistableBundle outPersistentState) {
        super.onSaveInstanceState(outState, outPersistentState);
        mSpaceNavigationView.onSaveInstanceState(outState);
    }

    @OnClick(R.id.backbutton)
    public void onClick(View v) {
        switch (v.getId()) {
            case R.id.backbutton:
                mNavController.navigateUp();
                break;
            case R.id.notificationicon:

                break;
        }
    }
}