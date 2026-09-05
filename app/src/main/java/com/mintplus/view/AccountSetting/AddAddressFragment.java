package com.mintplus.view.AccountSetting;

import android.content.Context;
import android.graphics.Color;
import android.graphics.PorterDuff;
import android.graphics.Typeface;
import android.location.Address;
import android.location.Geocoder;
import android.os.Bundle;
import android.text.TextUtils;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;
import android.widget.RelativeLayout;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.widget.AppCompatEditText;
import androidx.appcompat.widget.AppCompatImageView;
import androidx.appcompat.widget.AppCompatTextView;

import com.google.android.material.bottomsheet.BottomSheetDialogFragment;
import com.google.gson.Gson;
import com.mintplus.R;
import com.mintplus.data.network.request.AddressRequest;
import com.mintplus.data.network.response.AddressList;
import com.mintplus.di.utility.Utils;

import java.io.IOException;
import java.util.List;
import java.util.Locale;

import butterknife.BindView;
import butterknife.BindViews;
import butterknife.ButterKnife;
import butterknife.OnClick;

public class AddAddressFragment extends BottomSheetDialogFragment implements View.OnClickListener {

    @BindView(R.id.parentlayout)
    RelativeLayout mParentLayout;
    @BindViews({R.id.homeicon, R.id.officeicon, R.id.othericon})
    List<AppCompatImageView> mCompatImageview;
    @BindViews({R.id.save, R.id.cancel, R.id.tooltitle, R.id.homelabel, R.id.officelabel, R.id.otherlabel})
    List<AppCompatTextView> mCompatviews;
    @BindViews({R.id.houseno, R.id.address, R.id.city, R.id.zipcode, R.id.landmark, R.id.state, R.id.country, R.id.district})
    List<AppCompatEditText> mCompatEditViews;
    @BindViews({R.id.homelayout, R.id.officelayout, R.id.otherlayout})
    List<LinearLayout> mCompatlayout;
    private int mAddressType = 0;
    private AddressList mAddressModel;
    private OnLocationChangeListener mOnLocationChangeListener;

    public interface OnLocationChangeListener {
        void onLocationUpdate(AddressRequest aRequest);
    }

    public static AddAddressFragment newInstance(String aIsEditable, String aAddress,String aCoordinates) {
        AddAddressFragment aPaymentBottomSheet = new AddAddressFragment();
        Bundle bundle = new Bundle();
        bundle.putSerializable("Editable", aIsEditable);
        bundle.putSerializable("Address", aAddress);
        bundle.putSerializable("Coordinates", aCoordinates);
        aPaymentBottomSheet.setArguments(bundle);
        return aPaymentBottomSheet;
    }

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View aView = inflater.inflate(R.layout.bottomsheet_addaddress, container, false);
        ButterKnife.bind(this, aView);
        return aView;
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        super.onViewCreated(view, savedInstanceState);
        Variableinit();
    }

    private void Variableinit() {
        mAddressModel = new Gson().fromJson(getArguments().getString("Address"), AddressList.class);
        if (getArguments().getString("Editable").equalsIgnoreCase("0")) {
            mCompatviews.get(0).setText("Save");
            mCompatviews.get(2).setText("Add Address");
            Geocoder geocoder;
            List<Address> addresses = null;
            geocoder = new Geocoder(getActivity(), Locale.getDefault());
            String[] aLatlng = getArguments().getString("Coordinates").split(",");
            double aLatitude = Double.parseDouble(aLatlng[0]);
            double aLongitude = Double.parseDouble(aLatlng[1]);
            try {
                addresses = geocoder.getFromLocation(aLatitude, aLongitude, 1); // Here 1 represent max location result to returned, by documents it recommended 1 to 5
            } catch (IOException e) {
                e.printStackTrace();
            }
            if (addresses!=null && addresses.size()>0) {
                String address = addresses.get(0).getAddressLine(0); // If any additional address line present than only, check with max available address lines by getMaxAddressLineIndex()
                String city = addresses.get(0).getLocality();
                String state = addresses.get(0).getAdminArea();
                String country = addresses.get(0).getCountryName();
                String postalCode = addresses.get(0).getPostalCode();
                String knownName = addresses.get(0).getFeatureName();
                String street = addresses.get(0).getThoroughfare();

                if (!TextUtils.isEmpty(knownName))
                    mCompatEditViews.get(0).setText(knownName);
                if (!TextUtils.isEmpty(city))
                    mCompatEditViews.get(2).setText(city);
                if (!TextUtils.isEmpty(postalCode))
                    mCompatEditViews.get(3).setText(postalCode);
                if (!TextUtils.isEmpty(state))
                    mCompatEditViews.get(5).setText(state);
                if (!TextUtils.isEmpty(country))
                    mCompatEditViews.get(6).setText(country);
            }

        } else {
            mCompatviews.get(0).setText("Update");
            mCompatviews.get(2).setText("Edit Address");
            mCompatEditViews.get(0).setText(mAddressModel.houseno);
            mCompatEditViews.get(1).setText(mAddressModel.address);
            mCompatEditViews.get(2).setText(mAddressModel.city);
            mCompatEditViews.get(3).setText(mAddressModel.pincode);
            mCompatEditViews.get(4).setText(mAddressModel.landmark);
            mCompatEditViews.get(5).setText(mAddressModel.state);
            mCompatEditViews.get(6).setText(mAddressModel.country);
            mCompatEditViews.get(7).setText(mAddressModel.district);

            if (mAddressModel.addresstype.equalsIgnoreCase("Home"))
                setAddressTypeViews(1);
            else if (mAddressModel.addresstype.equalsIgnoreCase("Office"))
                setAddressTypeViews(2);
            else
                setAddressTypeViews(3);
        }
    }

    @OnClick({R.id.save, R.id.cancel, R.id.homelayout, R.id.officelayout, R.id.otherlayout})
    public void onClick(View v) {
        switch (v.getId()) {
            case R.id.save:
                String aHouseNoVal = mCompatEditViews.get(0).getText().toString();
                String aAddressVal = mCompatEditViews.get(1).getText().toString();
                String aCityVal = mCompatEditViews.get(2).getText().toString();
                String aZipCodeval = mCompatEditViews.get(3).getText().toString();
                String aLandmarkval = mCompatEditViews.get(4).getText().toString();
                String aStateVal = mCompatEditViews.get(5).getText().toString();
                String aCountryVal = mCompatEditViews.get(6).getText().toString();
                String aDistrictval = mCompatEditViews.get(7).getText().toString();
                String aAddressType = null;
                if (mAddressType == 1)
                    aAddressType = "Home";
                else if (mAddressType == 2)
                    aAddressType = "Office";
                else
                    aAddressType = "Other";

                if (mAddressType == 0) {
                    Utils.ShowSnackbar("Please select address type", mParentLayout);
                } else {
                    String aAddressSK = null;
                    if (getArguments().getString("Editable").equalsIgnoreCase("0"))
                        aAddressSK = "0";
                    else
                        aAddressSK = mAddressModel.ID;
                    if (aAddressSK.equalsIgnoreCase("0")) {
                        AddressRequest aRequest = new AddressRequest(mAddressModel.CustomerSK, aHouseNoVal, aAddressVal, aCityVal, aZipCodeval, mAddressModel.coordinates, aStateVal, aLandmarkval, aAddressType, aAddressSK, aCountryVal, aDistrictval, null);
                        mOnLocationChangeListener.onLocationUpdate(aRequest);
                    } else {
                        AddressRequest aRequest = new AddressRequest(mAddressModel.CustomerSK, aHouseNoVal, aAddressVal, aCityVal, aZipCodeval, mAddressModel.coordinates, aStateVal, aLandmarkval, aAddressType, aAddressSK, aCountryVal, aDistrictval, null);
                        mOnLocationChangeListener.onLocationUpdate(aRequest);
                    }
                    dismiss();
                }
                break;
            case R.id.cancel:
                dismiss();
                break;
            case R.id.homelayout:
                setAddressTypeViews(1);
                break;
            case R.id.officelayout:
                setAddressTypeViews(2);
                break;
            case R.id.otherlayout:
                setAddressTypeViews(3);
                break;
        }
    }

    private void setAddressTypeViews(int aType) {
        if (aType == 1) {
            mAddressType = 1;
            mCompatImageview.get(0).setColorFilter(Color.parseColor("#fd5296"), PorterDuff.Mode.SRC_ATOP);
            mCompatviews.get(3).setTextColor(Color.parseColor("#fd5296"));
            mCompatviews.get(3).setTypeface(Typeface.DEFAULT_BOLD);

            mCompatImageview.get(1).setColorFilter(Color.parseColor("#8D8D95"), PorterDuff.Mode.SRC_ATOP);
            mCompatviews.get(4).setTextColor(Color.parseColor("#8D8D95"));
            mCompatviews.get(4).setTypeface(Typeface.DEFAULT);

            mCompatImageview.get(2).setColorFilter(Color.parseColor("#8D8D95"), PorterDuff.Mode.SRC_ATOP);
            mCompatviews.get(5).setTextColor(Color.parseColor("#8D8D95"));
            mCompatviews.get(5).setTypeface(Typeface.DEFAULT);
        } else if (aType == 2) {
            mAddressType = 2;
            mCompatImageview.get(0).setColorFilter(Color.parseColor("#8D8D95"), PorterDuff.Mode.SRC_ATOP);
            mCompatviews.get(3).setTextColor(Color.parseColor("#8D8D95"));
            mCompatviews.get(3).setTypeface(Typeface.DEFAULT);

            mCompatImageview.get(1).setColorFilter(Color.parseColor("#fd5296"), PorterDuff.Mode.SRC_ATOP);
            mCompatviews.get(4).setTextColor(Color.parseColor("#fd5296"));
            mCompatviews.get(4).setTypeface(Typeface.DEFAULT_BOLD);

            mCompatImageview.get(2).setColorFilter(Color.parseColor("#8D8D95"), PorterDuff.Mode.SRC_ATOP);
            mCompatviews.get(5).setTextColor(Color.parseColor("#8D8D95"));
            mCompatviews.get(5).setTypeface(Typeface.DEFAULT);
        } else if (aType == 3) {
            mAddressType = 3;
            mCompatImageview.get(0).setColorFilter(Color.parseColor("#8D8D95"), PorterDuff.Mode.SRC_ATOP);
            mCompatviews.get(3).setTextColor(Color.parseColor("#8D8D95"));
            mCompatviews.get(3).setTypeface(Typeface.DEFAULT);

            mCompatImageview.get(1).setColorFilter(Color.parseColor("#8D8D95"), PorterDuff.Mode.SRC_ATOP);
            mCompatviews.get(4).setTextColor(Color.parseColor("#8D8D95"));
            mCompatviews.get(4).setTypeface(Typeface.DEFAULT);

            mCompatImageview.get(2).setColorFilter(Color.parseColor("#fd5296"), PorterDuff.Mode.SRC_ATOP);
            mCompatviews.get(5).setTextColor(Color.parseColor("#fd5296"));
            mCompatviews.get(5).setTypeface(Typeface.DEFAULT_BOLD);
        }
    }

    @OnClick(R.id.cancel)
    public void CancelOnclick() {
        dismiss();
    }

    @Override
    public void onAttach(Context context) {
        super.onAttach(context);
        mOnLocationChangeListener = (OnLocationChangeListener) getParentFragment();
    }
}