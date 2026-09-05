package com.mintplus.view.AccountSetting;

import android.content.Context;
import android.content.Intent;
import android.location.LocationManager;
import android.os.Bundle;
import android.provider.Settings;
import android.util.Log;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.RelativeLayout;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.core.location.LocationManagerCompat;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.recyclerview.widget.RecyclerView;

import com.google.gson.Gson;
import com.kaopiz.kprogresshud.KProgressHUD;
import com.mintplus.R;
import com.mintplus.data.network.request.AddressRequest;
import com.mintplus.data.network.response.AddressList;
import com.mintplus.data.viewmodel.AccountViewModel;
import com.mintplus.di.listeners.onTopsellingClick;
import com.mintplus.di.modules.PreferenceManager;
import com.mintplus.di.utility.AppConstants;
import com.mintplus.di.utility.LocationLiveData;
import com.mintplus.di.utility.Utils;
import com.mintplus.view.AccountSetting.adapter.ShippingAddressAdapter;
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
public class ShippingAddressFragment extends Fragment implements AddAddressFragment.OnLocationChangeListener, onTopsellingClick {

    @BindView(R.id.parentlayout)
    RelativeLayout mParentLayout;
    @BindView(R.id.addresslistview)
    RecyclerView mAddressListview;
    @BindView(R.id.addnewaddress)
    AppCompatTextView mAddNewAddressBtn;
    private double mLatitude, mLongitude;
    private boolean mAddressEdit = false;
    private int mPosition = 0;
    private boolean isAPIcall=false;

    private ShippingAddressAdapter mShippingAddressAdapter;
    private List<AddressList> mAddressListArray = new ArrayList<>();
    private KProgressHUD mKProgressHUD;
    private AccountViewModel mAccountViewModel;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View aView = inflater.inflate(R.layout.fragment_shippingadd, container, false);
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
        mKProgressHUD = KProgressHUD.create(getActivity())
                .setStyle(KProgressHUD.Style.SPIN_INDETERMINATE)
                .setCancellable(true)
                .setAnimationSpeed(2)
                .setDimAmount(0.5f);
        LocationLiveData aLocationLiveData = new LocationLiveData(getActivity());
        aLocationLiveData.observe(getActivity(), location -> {
            mLatitude = location.getLatitude();
            mLongitude = location.getLongitude();
        });

        mAccountViewModel.GetShippingAddress(new AddressRequest(PreferenceManager.getPrefInstance(getActivity()).getCustomerData().CustomerSK));
        listenforAllAddress();
        listenforAddaddressdata();
        listenforDeleteAddress();
    }

    private void listenforAllAddress() {
        mAccountViewModel.AllAddressLiveData.observe(getViewLifecycleOwner(), addressdata -> {
            if (Utils.isSuccess(addressdata.ServerMsg)) {
                mKProgressHUD.dismiss();
                mAddressListArray = addressdata.AddressList;
                mShippingAddressAdapter = new ShippingAddressAdapter(mAddressListArray, ShippingAddressFragment.this);
                mAddressListview.setAdapter(mShippingAddressAdapter);
            } else {
                mKProgressHUD.dismiss();
                Utils.ShowSnackbar(addressdata.ServerMsg.DisplayMsg, mParentLayout);
            }
        });
    }

    private void listenforAddaddressdata() {
        mAccountViewModel.AddAddressLiveData.observe(getViewLifecycleOwner(), addressdata -> {
            if (Utils.isSuccess(addressdata.ServerMsg)) {
                if (isAPIcall) {
                    isAPIcall=false;
                    mKProgressHUD.dismiss();
                    if (mAddressEdit) {
                        mAddressListArray.remove(mPosition);
                        mAddressListArray.add(addressdata.AddressList.get(0));
                        mShippingAddressAdapter.notifyDataSetChanged();
                    } else {
                        mAddressListArray.add(addressdata.AddressList.get(0));
                        mShippingAddressAdapter.notifyDataSetChanged();
                        Utils.ShowSnackbar(addressdata.ServerMsg.DisplayMsg, mParentLayout);
                    }
                }
            } else {
                mKProgressHUD.dismiss();
                Utils.ShowSnackbar(addressdata.ServerMsg.DisplayMsg, mParentLayout);
            }
        });
    }

    @OnClick(R.id.addnewaddress)
    public void AddAddressOnclick() {
        if (Utils.isLocationEnabled(getActivity())) {

            String aCoordinates = new DecimalFormat("##.#######").format(mLatitude) + "," + new DecimalFormat("##.#######").format(mLongitude);
            if (!mAddressEdit) {
                AddressList aAddressList = new AddressList();
                aAddressList.coordinates = aCoordinates;
                aAddressList.CustomerSK = PreferenceManager.getPrefInstance(getActivity()).getCustomerData().CustomerSK;
                AddAddressFragment aAddAddressFragment =
                        AddAddressFragment.newInstance("0", new Gson().toJson(aAddressList), aCoordinates);
                aAddAddressFragment.show(getChildFragmentManager(),
                        "ActionBottomDialog");
            }

          /*  Intent intent = new PlacePicker.IntentBuilder()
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
                        AddressData aData = fragmentActivityResult.data().getParcelableExtra(com.sucho.placepicker.Constants.ADDRESS_INTENT);
                        String aCoordinates = new DecimalFormat("##.#######").format(aData.getLatitude()) + "," + new DecimalFormat("##.#######").format(aData.getLongitude());
                        if (!mAddressEdit) {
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
        Log.e("request", new Gson().toJson(aRequest));
        if (aRequest != null) {
            mKProgressHUD.show();
            isAPIcall=true;
            mAccountViewModel.AddShippingAddress(aRequest);
        }
    }

    @Override
    public void onTopsellingClick(int aPosition, int aType, int aQuantity) {
        if (aType == 1) {
            mAddressEdit = true;
            mPosition = aPosition;
            AddAddressFragment aAddAddressFragment =
                    AddAddressFragment.newInstance("1", new Gson().toJson(mAddressListArray.get(aPosition)), null);
            aAddAddressFragment.show(getChildFragmentManager(),
                    "ActionBottomDialog");
        } else if (aType == 2) {
            mPosition = aPosition;
            mKProgressHUD.show();
           // Log.e("request",new Gson().toJson(new AddressRequest(mAddressListArray.get(aPosition).CustomerSK, mAddressListArray.get(aPosition).ID)));
            mAccountViewModel.DeleteShippingAddress(new AddressRequest(mAddressListArray.get(aPosition).CustomerSK, mAddressListArray.get(aPosition).ID));
        }
    }

    private void listenforDeleteAddress() {
        mAccountViewModel.DeleteAddressLiveData.observe(getViewLifecycleOwner(), addressdata -> {
            if (Utils.isSuccess(addressdata.ServerMsg)) {
                mKProgressHUD.dismiss();
                mAddressListArray.remove(mPosition);
                mAddressListArray.add(addressdata.AddressList.get(0));
                mShippingAddressAdapter.notifyDataSetChanged();
                /*if (mAddressListArray.size() == 1) {
                    mAddressListArray.clear();
                    mShippingAddressAdapter.notifyDataSetChanged();
                } else {
                    if (mAddressListArray.size()>0) {
                        mAddressListArray.remove(mPosition);
                        mShippingAddressAdapter.notifyDataSetChanged();
                    }
                }*/
                Utils.ShowSnackbar(addressdata.ServerMsg.DisplayMsg, mParentLayout);
            } else {
                mKProgressHUD.dismiss();
                Utils.ShowSnackbar(addressdata.ServerMsg.DisplayMsg, mParentLayout);
            }
        });
    }
}