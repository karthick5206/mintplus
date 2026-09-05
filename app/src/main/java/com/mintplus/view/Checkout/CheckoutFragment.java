package com.mintplus.view.Checkout;

import android.annotation.SuppressLint;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.PorterDuff;
import android.os.Bundle;
import android.provider.Settings;
import android.text.Html;
import android.text.TextUtils;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.RelativeLayout;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.widget.AppCompatImageView;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.navigation.Navigation;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.bumptech.glide.Glide;
import com.google.gson.Gson;
import com.kaopiz.kprogresshud.KProgressHUD;
import com.mintplus.R;
import com.mintplus.data.network.request.AddressRequest;
import com.mintplus.data.network.request.CommonRequest;
import com.mintplus.data.network.response.AddressList;
import com.mintplus.data.network.response.ProductsList;
import com.mintplus.data.viewmodel.AccountViewModel;
import com.mintplus.data.viewmodel.ConnexionViewModel;
import com.mintplus.data.viewmodel.HomeViewModel;
import com.mintplus.database.MintDatabase;
import com.mintplus.di.listeners.onTopsellingClick;
import com.mintplus.di.modules.PreferenceManager;
import com.mintplus.di.utility.AppConstants;
import com.mintplus.di.utility.LocationLiveData;
import com.mintplus.di.utility.Utils;
import com.mintplus.view.AccountSetting.AddAddressFragment;
import com.mintplus.view.Checkout.adapter.CartListAdapter;
import com.sucho.placepicker.AddressData;
import com.sucho.placepicker.MapType;
import com.sucho.placepicker.PlacePicker;

import java.text.DecimalFormat;
import java.util.ArrayList;
import java.util.List;

import butterknife.BindView;
import butterknife.ButterKnife;
import butterknife.OnClick;
import dagger.hilt.android.AndroidEntryPoint;
import rx_activity_result2.RxActivityResult;

@AndroidEntryPoint
public class CheckoutFragment extends Fragment implements onTopsellingClick, View.OnClickListener, ChangeAddressBotomsheet.OnLocationChangeListener, AddAddressFragment.OnLocationChangeListener {

    @BindView(R.id.productsrecyclerview)
    RecyclerView mCartProductsView;
    @BindView(R.id.parentlayout)
    RelativeLayout mParentLayout;
    @BindView(R.id.coupontitle)
    AppCompatTextView mCouponTitle;
    @BindView(R.id.subtotaldetail)
    AppCompatTextView mSubTotalValue;
    @BindView(R.id.gstlabel)
    AppCompatTextView mGstLabel;
    @BindView(R.id.gstdetail)
    AppCompatTextView mGSTTotalValue;
    @BindView(R.id.deliverylabel)
    AppCompatTextView mDeliveryLabel;
    @BindView(R.id.deliverydetail)
    AppCompatTextView mDeliveryValue;
    @BindView(R.id.topaydetail)
    AppCompatTextView mTopPayableValue;
    @BindView(R.id.topaylabel)
    AppCompatTextView mTopPayableLabel;
    @BindView(R.id.addresstitle)
    AppCompatTextView mAddressTitle;
    @BindView(R.id.changelocation)
    AppCompatTextView mChangeLocation;
    @BindView(R.id.areaname)
    AppCompatTextView mAreaname;
    @BindView(R.id.payableamount)
    AppCompatTextView mPayableAmount;
    @BindView(R.id.proceedtopay)
    AppCompatTextView mProceedtoPay;
    @BindView(R.id.toroundlabel)
    AppCompatTextView mRoundOffLabel;
    @BindView(R.id.torounddetail)
    AppCompatTextView mRoundOff;
    @BindView(R.id.rewardslabel)
    AppCompatTextView mRewardsLabel;
    @BindView(R.id.rewardsdetail)
    AppCompatTextView mRewardsdetail;
    @BindView(R.id.couponlabel)
    AppCompatTextView mCouponLabel;
    @BindView(R.id.coupondetail)
    AppCompatTextView mCouponAmount;
    @BindView(R.id.yousaved)
    AppCompatTextView mYousaved;
    @BindView(R.id.nexticon)
    AppCompatImageView mNextIcon;
    @BindView(R.id.addressicon)
    AppCompatImageView mAddressIcon;
    @BindView(R.id.offdericons)
    AppCompatImageView mOfferIcon;

    private double mLatitude, mLongitude, mRoundOffAmt, mTotalProductPrice, mIndivOffer;
    private boolean isLoaded = false;
    private KProgressHUD mKProgressHUD;
    private AccountViewModel mAccountViewModel;
    private HomeViewModel mHomeViewModel;
    private ConnexionViewModel mConnexionViewModel;
    private MintDatabase mMintDatabase;
    private CartListAdapter mCartListAdapter;
    private List<ProductsList> mProductsList = new ArrayList<>();
    int mReferralRewards = 0, mAddressCount = 0;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View aView = inflater.inflate(R.layout.fragment_cart, container, false);
        mAccountViewModel = new ViewModelProvider(this).get(AccountViewModel.class);
        mConnexionViewModel = new ViewModelProvider(this).get(ConnexionViewModel.class);
        mHomeViewModel = new ViewModelProvider(this).get(HomeViewModel.class);
        ButterKnife.bind(this, aView);
        return aView;
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        super.onViewCreated(view, savedInstanceState);
        if (view != null)
            Variableinit();
    }

    private void Variableinit() {
        LocationLiveData aLocationLiveData = new LocationLiveData(getActivity());
        aLocationLiveData.observe(getActivity(), location -> {
            mLatitude = location.getLatitude();
            mLongitude = location.getLongitude();
        });
        mKProgressHUD = KProgressHUD.create(getActivity())
                .setStyle(KProgressHUD.Style.SPIN_INDETERMINATE)
                .setCancellable(true)
                .setAnimationSpeed(2)
                .setDimAmount(0.5f);
        mOfferIcon.setColorFilter(Color.parseColor("#969393"), PorterDuff.Mode.SRC_ATOP);
        mMintDatabase = MintDatabase.getInstance(getContext());
        LinearLayoutManager aLinearLayoutManager
                = new LinearLayoutManager(requireContext(), LinearLayoutManager.VERTICAL, false);
        mCartProductsView.setLayoutManager(aLinearLayoutManager);
        CommonRequest aRequest = new CommonRequest();
        aRequest.CustomerSK = PreferenceManager.getPrefInstance(getActivity()).getCustomerData().CustomerSK;
        mConnexionViewModel.GetReferralPoints(aRequest);
        ListenforReferralRewards();
        ListenforData();

    }

    private void ListenforReferralRewards() {
        mConnexionViewModel.ReferralLiveData.observe(getViewLifecycleOwner(), referralrewards -> {
            if (Utils.isSuccess(referralrewards.ServerMsg)) {
                mReferralRewards = referralrewards.Rewards;
                mAddressCount = referralrewards.AddressCount;
                if (mReferralRewards == 0) {
                    mRewardsLabel.setVisibility(View.GONE);
                    mRewardsdetail.setVisibility(View.GONE);
                } else {
                    mRewardsLabel.setVisibility(View.VISIBLE);
                    mRewardsdetail.setVisibility(View.VISIBLE);
                    mRewardsdetail.setText("\u20b9" + String.valueOf(mReferralRewards));
                    mRewardsdetail.setTextColor(Color.RED);
                }
                LoadDeliveryAddress();
                /* ListenforData();*/
            }
        });
    }

    private void LoadDeliveryAddress() {
        if (mAddressCount > 0) {
            mChangeLocation.setText("Change");
            mAreaname.setText(PreferenceManager.getPrefInstance(getActivity()).getCustomeraddress().address);
            if (PreferenceManager.getPrefInstance(getActivity()).getCustomeraddress().addresstype.equalsIgnoreCase("Home")) {
                Glide.with(mAddressIcon).load(R.drawable.ic_homeaddress).into(mAddressIcon);
                mAddressTitle.setText("Deliver to Home");
            } else if (PreferenceManager.getPrefInstance(getActivity()).getCustomeraddress().addresstype.equalsIgnoreCase("Office")) {
                Glide.with(mAddressIcon).load(R.drawable.ic_officeaddress).into(mAddressIcon);
                mAddressTitle.setText("Deliver to Office");
            } else {
                Glide.with(mAddressIcon).load(R.drawable.ic_locationaddress).into(mAddressIcon);
                mAddressTitle.setText("Deliver to Other");
            }
        } else {
            mChangeLocation.setText("Add Address");
        }
    }

    private void ListenforData() {
        AppConstants.mGSTAmount = new ArrayList<>();
        mProductsList = new ArrayList<>();
        mProductsList.addAll(mMintDatabase.mCartDao().getAllproducts());
        mCartListAdapter = new CartListAdapter(mProductsList, CheckoutFragment.this);
        mCartProductsView.setAdapter(mCartListAdapter);
        UpdatePriceGst(AppConstants.isOfferApplied, false);
    }

    private void UpdatePriceGst(boolean aOfferLoaded, boolean isManaged) {
        if (!aOfferLoaded) {
            AppConstants.mOfferAmount = 0;
            AppConstants.isOfferApplied = false;
            AppConstants.mOfferCode = null;
        } else {
            AppConstants.mGSTAmount = new ArrayList<>();
            mCartProductsView.getAdapter().notifyDataSetChanged();
        }
        if (mProductsList.size() > 0) {
            if (PreferenceManager.getPrefInstance(getActivity()).getShopConfigData().ShowGst == 0) {
                double aTotalPrice = Double.parseDouble(mMintDatabase.mCartDao().getSumofPrice());
                mTotalProductPrice = Double.parseDouble(mMintDatabase.mCartDao().getSumofPrice());
                mSubTotalValue.setText("\u20b9" + String.format("%.02f", aTotalPrice));
                if (mReferralRewards > 0) {
                    aTotalPrice = aTotalPrice - mReferralRewards;
                }
                mRoundOffLabel.setVisibility(View.GONE);
                mRoundOff.setVisibility(View.GONE);
                if (aOfferLoaded) {
                    mCouponLabel.setVisibility(View.VISIBLE);
                    mCouponAmount.setVisibility(View.VISIBLE);
                    mCouponAmount.setText("- " + "\u20b9" + AppConstants.mOfferAmount);
                    double aOfferAmt = AppConstants.mOfferAmount;
                    aTotalPrice = aTotalPrice - aOfferAmt;

                    mTopPayableValue.setText("\u20b9" + String.format("%.02f", aTotalPrice));
                    mPayableAmount.setText("\u20b9" + String.format("%.02f", aTotalPrice));
                } else {
                    mCouponLabel.setVisibility(View.GONE);
                    mCouponAmount.setVisibility(View.GONE);
                    mTopPayableValue.setText("\u20b9" + String.format("%.02f", aTotalPrice));
                    mPayableAmount.setText("\u20b9" + String.format("%.02f", aTotalPrice));
                }

                mGstLabel.setVisibility(View.GONE);
                mGSTTotalValue.setVisibility(View.GONE);
            } else {

                double aOfferPrice = (double) AppConstants.mOfferAmount;
                mIndivOffer = aOfferPrice / mMintDatabase.mCartDao().getIndivproducts();

                double aTotalPrice = Double.parseDouble(mMintDatabase.mCartDao().getSumofPrice());
                mTotalProductPrice = Double.parseDouble(mMintDatabase.mCartDao().getSumofPrice());
                double aGST = 0.0;
                if (AppConstants.isOfferApplied) {

                    for (ProductsList aProduct : mProductsList
                    ) {
                        double aPrice = Double.parseDouble(aProduct.price);
                        aPrice = aPrice - mIndivOffer;
                        double aGstSum = Double.parseDouble(aProduct.IGST) + Double.parseDouble(aProduct.CGST) + Double.parseDouble(aProduct.SGST);
                        aPrice = (aPrice * aGstSum) / 100;
                        double aQuantity = Double.parseDouble(aProduct.SelectedQuantity);
                        aPrice = aPrice * aQuantity;
                        AppConstants.mGSTAmount.add(String.valueOf(aPrice));
                    }


                  /*  double aPriceTotal=mMintDatabase.mCartDao().getCartCount();
                    double aCouponAmt=AppConstants.mOfferAmount;
                    aPriceTotal=aPriceTotal-aCouponAmt;*/
                    for (int a = 0; a < AppConstants.mGSTAmount.size(); a++) {
                        aGST = aGST + Float.parseFloat(AppConstants.mGSTAmount.get(a));
                    }

                } else
                    aGST = mMintDatabase.mCartDao().GetSumofGST();
                double aTotalDelivery = mMintDatabase.mCartDao().getDeliveryPrice();
                double aTotalPay = 0.0;
                if (aOfferLoaded) {
                    aTotalPay = aGST + aTotalPrice + aTotalDelivery;
                    if (aTotalPay > AppConstants.mOfferAmount) {
                        aTotalPay = aGST + aTotalPrice + aTotalDelivery - AppConstants.mOfferAmount;
                    }
                } else
                    aTotalPay = aGST + aTotalPrice + aTotalDelivery;
                mSubTotalValue.setText("\u20b9" + String.format("%.02f", aTotalPrice));
                if (aGST != 0)
                    mGSTTotalValue.setText("\u20b9" + String.format("%.02f", aGST));
                else {
                    mGstLabel.setVisibility(View.GONE);
                    mGSTTotalValue.setVisibility(View.GONE);
                }

                if (aTotalDelivery == 0.0)
                    mDeliveryValue.setText("Free");
                else
                    mDeliveryValue.setText("\u20b9" + String.format("%.02f", aTotalDelivery));

                double aRoundOff = Math.round(aTotalPay);
                if (mReferralRewards > 0)
                    aRoundOff = aRoundOff - mReferralRewards;

                if (mReferralRewards > 0)
                    aTotalPay = aTotalPay - mReferralRewards;
                mRoundOff.setText("\u20b9" + String.format("%.02f", aTotalPay));
                if (aOfferLoaded) {
                    mCouponLabel.setVisibility(View.VISIBLE);
                    mCouponAmount.setVisibility(View.VISIBLE);
                    mCouponAmount.setText("- " + "\u20b9" + AppConstants.mOfferAmount);

                    if (aTotalPay % 1 == 0) {
                        mTopPayableLabel.setVisibility(View.GONE);
                        mTopPayableValue.setVisibility(View.GONE);
                    }
                    mTopPayableValue.setText("\u20b9" + String.format("%.02f", aRoundOff));
                    mPayableAmount.setText("\u20b9" + String.format("%.02f", aRoundOff));

                } else {
                    mCouponLabel.setVisibility(View.GONE);
                    mCouponAmount.setVisibility(View.GONE);
                    mTopPayableValue.setText("\u20b9" + String.format("%.02f", aRoundOff));
                    mPayableAmount.setText("\u20b9" + String.format("%.02f", aRoundOff));
                    mRoundOffAmt = aRoundOff;
                }
            }

            if (PreferenceManager.getPrefInstance(getActivity()).getShopConfigData().ShowDelivery == 0) {
                mDeliveryLabel.setVisibility(View.GONE);
                mDeliveryValue.setVisibility(View.GONE);
            } else {
                mDeliveryLabel.setVisibility(View.VISIBLE);
                mDeliveryValue.setVisibility(View.VISIBLE);
            }
            if (isManaged) {
                UpdateOfferDetails();
            }
            if (!Utils.isEmpty(mMintDatabase.mCartDao().getSumofMRPPrice())) {
                mYousaved.setText("You saved \u20b9" + mMintDatabase.mCartDao().getSumofMRPPrice());
            } else
                mYousaved.setVisibility(View.GONE);


        } else {
            Navigation.findNavController(getView()).navigateUp();
        }
    }

    @Override
    public void onTopsellingClick(int aPosition, int aType, int aQuantity) {
        if (mProductsList.size() > 0 && aPosition >= 0) {
            if (aType == 1) {
                mMintDatabase.mCartDao().DeleteCartProduct(mProductsList.get(aPosition));
                mProductsList.remove(aPosition);
                mCartListAdapter.notifyDataSetChanged();
                UpdatePriceGst(false, true);
            } else if (aType == 2) {
                if (Integer.parseInt(mProductsList.get(aPosition).quantity) > Integer.parseInt(mProductsList.get(aPosition).SelectedQuantity)) {
                    int aQuantityAvl;
                    if (Utils.isEmpty(mProductsList.get(aPosition).SelectedQuantity)) {
                        mProductsList.get(aPosition).SelectedQuantity = "1";
                        aQuantityAvl = 1;
                    } else {
                        aQuantityAvl = Integer.parseInt(mProductsList.get(aPosition).SelectedQuantity);
                        aQuantityAvl = aQuantityAvl + 1;
                        mProductsList.get(aPosition).SelectedQuantity = String.valueOf(aQuantityAvl);
                    }
                    mCartListAdapter.notifyDataSetChanged();
                    mMintDatabase.mCartDao().UpdateProducts(String.valueOf(aQuantityAvl), mProductsList.get(aPosition).ProductID);
                } else
                    Utils.ShowSnackbar(getString(R.string.available_quantity), mParentLayout);
                UpdatePriceGst(false, true);
            } else if (aType == 3) {
                int aQuantityAvl = Integer.parseInt(mProductsList.get(aPosition).SelectedQuantity);
                if (aQuantityAvl == 0) {
                    mMintDatabase.mCartDao().DeleteCartProduct(mProductsList.get(aPosition));
                    mProductsList.remove(aPosition);
                } else {
                    aQuantityAvl = aQuantityAvl - 1;
                    mProductsList.get(aPosition).SelectedQuantity = String.valueOf(aQuantityAvl);
                    if (mProductsList.get(aPosition).SelectedQuantity.equalsIgnoreCase("0")) {
                        mMintDatabase.mCartDao().DeleteCartProduct(mProductsList.get(aPosition));
                        mProductsList.remove(aPosition);
                    } else {
                        mMintDatabase.mCartDao().UpdateProducts(String.valueOf(aQuantityAvl), mProductsList.get(aPosition).ProductID);
                    }
                }

                mCartListAdapter.notifyDataSetChanged();
                UpdatePriceGst(false, true);
            }
        }
    }

    @OnClick({R.id.proceedtopay, R.id.changelocation, R.id.coupontitle, R.id.nexticon})
    public void onClick(View v) {
        Bundle aBundle = new Bundle();
        if (v.getId() == R.id.nexticon) {
            if (AppConstants.isOfferApplied) {
                mCouponTitle.setText(getString(R.string.apply_coupons));
                mCouponLabel.setVisibility(View.GONE);
                mCouponAmount.setVisibility(View.GONE);
                mNextIcon.setImageResource(R.drawable.ic_arrowright);
                mMintDatabase.mCartDao().UpdateProductOffer();
                UpdatePriceGst(false, false);
            }
        } else if (v.getId() == R.id.coupontitle) {
            aBundle.putString("amount", String.valueOf(mTotalProductPrice));
            Navigation.findNavController(getView()).navigate(R.id.action_CheckoutFragment_to_CouponFragment, aBundle);
        } else if (v.getId() == R.id.proceedtopay) {
            String aPayAmt = mTopPayableValue.getText().toString();
            aPayAmt = aPayAmt.replace("\u20b9", "");
            double aPayableOrder= Double.parseDouble(aPayAmt);
            if (aPayableOrder < AppConstants.mMinOrder) {
                String aMsg=getString(R.string.minorder)+" "+"\u20b9"+""+AppConstants.mMinOrder;
                Utils.ShowSnackbar(aMsg, mParentLayout);
            } else if (mAddressCount == 0) {
                Utils.ShowSnackbar(getString(R.string.add_deliveryaddress), mParentLayout);
            } else {
                String aGstdet = mGSTTotalValue.getText().toString();
                aGstdet = aGstdet.replace("\u20b9", "");

                mMintDatabase.mCartDao().UpdateIndivPro((long) mIndivOffer);
                aBundle.putInt("rewards", mReferralRewards);
                aBundle.putInt("couponamount", AppConstants.mOfferAmount);
                aBundle.putString("couponcode", AppConstants.mOfferCode);
                aBundle.putString("payableamt", aPayAmt);
                aBundle.putString("GST", aGstdet);
                Navigation.findNavController(getView()).navigate(R.id.action_CheckoutFragment_to_FinalCheckoutFragment, aBundle);
            }
        } else if (v.getId() == R.id.changelocation) {
            if (mChangeLocation.getText().toString().equalsIgnoreCase("Add Address")) {
                AddAddressOnclick();
            } else {
                isLoaded = true;
                mAccountViewModel.GetShippingAddress(new AddressRequest(PreferenceManager.getPrefInstance(getActivity()).getCustomerData().CustomerSK,"1",null));
                listenforAllAddress();
            }
        }
    }

    @SuppressLint("CheckResult")
    public void AddAddressOnclick() {
        if (Utils.isLocationEnabled(getActivity())) {
            String aCoordinates = new DecimalFormat("##.#######").format(mLatitude) + "," + new DecimalFormat("##.#######").format(mLongitude);
            AddressList aAddressList = new AddressList();
            aAddressList.coordinates = aCoordinates;
            aAddressList.CustomerSK = PreferenceManager.getPrefInstance(getActivity()).getCustomerData().CustomerSK;
            AddAddressFragment aAddAddressFragment =
                    AddAddressFragment.newInstance("0", new Gson().toJson(aAddressList), aCoordinates);
            aAddAddressFragment.show(getChildFragmentManager(),
                    "ActionBottomDialog");
     /*       Intent intent = new PlacePicker.IntentBuilder()
                    .setLatLong(mLatitude, mLongitude)  // Initial Latitude and Longitude the Map will load into
                    .showLatLong(true)  // Show Coordinates in the Activity
                    .setMapZoom(12.0f)  // Map Zoom Level. Default: 14.0
                    .setAddressRequired(true) // Set If return only Coordinates if cannot fetch Address for the coordinates. Default: True
                    .hideMarkerShadow(true) // Hides the shadow under the map marker. Default: False
                    .setMarkerImageImageColor(R.color.colorPrimary)
                    .setFabColor(R.color.purple_700)
                    .setPrimaryTextColor(R.color.red) // Change text color of Shortened Address
                    .setSecondaryTextColor(R.color.purple_500) // Change text color of full Address
                    .setBottomViewColor(R.color.white) // Change Address View Background Color (Default: White)
                    //.setMapRawResourceStyle(R.raw.map_style)  //Set Map Style (https://mapstyle.withgoogle.com/)
                    .setMapType(MapType.NORMAL)
                    .setPlaceSearchBar(false, AppConstants.mGoogleAPIKEY) //Activate GooglePlace Search Bar. Default is false/not activated. SearchBar is a chargeable feature by Google
                    .onlyCoordinates(true)  //Get only Coordinates from Place Picker
                    .hideLocationButton(false)   //Hide Location Button (Default: false)
                    .disableMarkerAnimation(true)   //Disable Marker Animation (Default: false)
                    .build(getActivity());

            RxActivityResult.on(getActivity()).startIntent(intent)
                    .subscribe(fragmentActivityResult -> {
                        if (!TextUtils.isEmpty(com.sucho.placepicker.Constants.ADDRESS_INTENT.toString())) {
                            AddressData aData = fragmentActivityResult.data().getParcelableExtra(com.sucho.placepicker.Constants.ADDRESS_INTENT);
                            String aCoordinates = new DecimalFormat("##.#######").format(aData.getLatitude()) + "," + new DecimalFormat("##.#######").format(aData.getLongitude());
                            AddressList aAddressList = new AddressList();
                            aAddressList.coordinates = aCoordinates;
                            aAddressList.CustomerSK = PreferenceManager.getPrefInstance(getActivity()).getCustomerData().CustomerSK;
                            AddAddressFragment aAddAddressFragment =
                                    AddAddressFragment.newInstance("0", new Gson().toJson(aAddressList), aCoordinates);
                            aAddAddressFragment.show(getChildFragmentManager(),
                                    "ActionBottomDialog");
                        }
                    });*/
        } else {
            startActivity(new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS));
        }
    }

    @Override
    public void onLocationUpdate(AddressRequest aRequest) {
        // Log.e("request", new Gson().toJson(aRequest));
        if (aRequest != null) {
            mKProgressHUD.show();
            mAccountViewModel.AddShippingAddress(aRequest);
            listenforAddaddressdata();
        }
    }

    private void listenforAddaddressdata() {
        mAccountViewModel.AddAddressLiveData.observe(getViewLifecycleOwner(), addressdata -> {
            if (Utils.isSuccess(addressdata.ServerMsg)) {
                mKProgressHUD.dismiss();
                AddressList aListModel = addressdata.AddressList.get(0);
                if (addressdata.AddressList.size() > 0) {
                    mAddressCount = 1;
                } else
                    mAddressCount = 0;
                PreferenceManager.getPrefInstance(getActivity()).saveCustomeraddress(new Gson().toJson(aListModel));
                LoadDeliveryAddress();
            } else {
                mKProgressHUD.dismiss();
                Utils.ShowSnackbar(addressdata.ServerMsg.DisplayMsg, mParentLayout);
            }
        });
    }

    private void UpdateOfferDetails() {
        mKProgressHUD.show();
        CommonRequest aRequest = new CommonRequest();
        aRequest.Type = "1";
        aRequest.CustomerSK = PreferenceManager.getPrefInstance(getContext()).getCustomerData().CustomerSK;
        aRequest.orderamount = String.valueOf(mTotalProductPrice);//mRoundOffAmt
        mHomeViewModel.getCouponsList(aRequest);
        LoadCoupons();
    }

    private void LoadCoupons() {
        mHomeViewModel.mCouponsLiveData.observe(getViewLifecycleOwner(), couponResponse -> {
            if (Utils.isSuccess(couponResponse.ServerMsg)) {
                mKProgressHUD.dismiss();
                if (!couponResponse.Type.equalsIgnoreCase("1") || !couponResponse.Type.equalsIgnoreCase("2")) {
                    String aSecondLine = "<font color='#f48fb1' size='8'>Offer applied on the bill</font>";
                    if (couponResponse.CouponList.size() == 0) {
                        mCouponTitle.setText(getString(R.string.apply_coupons));
                        mCouponLabel.setVisibility(View.GONE);
                        mCouponAmount.setVisibility(View.GONE);
                        mNextIcon.setImageResource(R.drawable.ic_arrowright);
                        UpdatePriceGst(false, false);
                    } else if (couponResponse.CouponList.size() > 1) {
                        mCouponTitle.setText(getString(R.string.apply_coupons));
                        mCouponLabel.setVisibility(View.GONE);
                        mCouponAmount.setVisibility(View.GONE);
                        mNextIcon.setImageResource(R.drawable.ic_arrowright);
                        UpdatePriceGst(false, false);
                    } else {
                        AppConstants.isOfferApplied = true;
                        AppConstants.mOfferCode = couponResponse.CouponList.get(0).OfferCode;
                        AppConstants.mOfferAmount = Integer.parseInt(couponResponse.CouponList.get(0).OfferAmount);
                        mCouponTitle.setText(Html.fromHtml(AppConstants.mOfferCode + "<br>" + aSecondLine));
                        mNextIcon.setImageResource(R.drawable.ic_closeic);
                        mNextIcon.setColorFilter(Color.parseColor("#000000"), PorterDuff.Mode.SRC_ATOP);
                        UpdatePriceGst(AppConstants.isOfferApplied, false);
                    }
                }
            } else {
                mKProgressHUD.dismiss();
                Utils.ShowSnackbar(couponResponse.ServerMsg.DisplayMsg, getView());
            }
        });
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        if (mKProgressHUD != null) {
            mKProgressHUD.dismiss();
        }
    }

    private void listenforAllAddress() {
        mAccountViewModel.AllAddressLiveData.observe(getViewLifecycleOwner(), addressdata -> {
            if (Utils.isSuccess(addressdata.ServerMsg)) {
                mKProgressHUD.dismiss();
                if (isLoaded) {
                    isLoaded = false;
                    ChangeAddressBotomsheet aChangeAddressBotomsheet =
                            ChangeAddressBotomsheet.newInstance(new Gson().toJson(addressdata));
                    aChangeAddressBotomsheet.show(getChildFragmentManager(),
                            "ActionBottomDialog");
                }

            } else {
                mKProgressHUD.dismiss();
                Utils.ShowSnackbar(addressdata.ServerMsg.DisplayMsg, getView());
            }
        });
    }

    @Override
    public void onLocationUpdate() {
        LoadDeliveryAddress();
    }

    @Override
    public void onResume() {
        super.onResume();
        if (AppConstants.mIsOrderSuccess) {
            AppConstants.mIsOrderSuccess = false;
            Navigation.findNavController(getView()).navigateUp();
        } else if (AppConstants.isOfferApplied) {
            String aSecondLine = "<font color='#f48fb1' size='8'>Offer applied on the bill</font>";
            mCouponTitle.setText(Html.fromHtml(AppConstants.mOfferCode + "<br>" + aSecondLine));
            mNextIcon.setImageResource(R.drawable.ic_closeic);
            mNextIcon.setColorFilter(Color.parseColor("#000000"), PorterDuff.Mode.SRC_ATOP);
            UpdatePriceGst(AppConstants.isOfferApplied, false);
            // UpdateOfferPrice(AppConstants.isOfferApplied, false);
        }
    }
}