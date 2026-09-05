package com.mintplus.view.Checkout;

import android.content.Context;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.recyclerview.widget.RecyclerView;

import com.google.android.material.bottomsheet.BottomSheetDialogFragment;
import com.google.gson.Gson;
import com.mintplus.R;
import com.mintplus.data.network.response.AddressList;
import com.mintplus.data.network.response.AddressResponse;
import com.mintplus.di.listeners.onCategoryClick;
import com.mintplus.di.modules.PreferenceManager;
import com.mintplus.view.Checkout.adapter.ChangeAddressAdapter;

import java.util.ArrayList;
import java.util.List;

import butterknife.BindView;
import butterknife.ButterKnife;
import dagger.hilt.android.AndroidEntryPoint;

@AndroidEntryPoint
public class ChangeAddressBotomsheet extends BottomSheetDialogFragment implements onCategoryClick {


    @BindView(R.id.addresslistview)
    RecyclerView mAddressRecylerview;

    private List<AddressList> mAddressListArray = new ArrayList<>();
    private ChangeAddressAdapter mChangeAddressAdapter;
    private OnLocationChangeListener mOnLocationChangeListener;

    public static ChangeAddressBotomsheet newInstance(String aGson) {
        ChangeAddressBotomsheet aChangeAddressBotomsheet = new ChangeAddressBotomsheet();
        Bundle bundle = new Bundle();
        bundle.putSerializable("gson", aGson);
        aChangeAddressBotomsheet.setArguments(bundle);
        return aChangeAddressBotomsheet;
    }

    public interface OnLocationChangeListener {
        void onLocationUpdate();
    }

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View aView = inflater.inflate(R.layout.bs_changeaadress, container, false);

        ButterKnife.bind(this, aView);
        return aView;
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        super.onViewCreated(view, savedInstanceState);
        Variableinit();
    }

    private void Variableinit() {
        AddressResponse aAddressModel=new Gson().fromJson(getArguments().getString("gson"),AddressResponse.class);
        mAddressListArray = aAddressModel.AddressList;
        mChangeAddressAdapter = new ChangeAddressAdapter(mAddressListArray, ChangeAddressBotomsheet.this);
        mAddressRecylerview.setAdapter(mChangeAddressAdapter);
    }

    @Override
    public void onAttach(Context context) {
        super.onAttach(context);
        mOnLocationChangeListener = (OnLocationChangeListener) getParentFragment();
    }

    @Override
    public void onCategoryClick(int aPosition) {
        PreferenceManager.getPrefInstance(getActivity()).saveCustomeraddress(new Gson().toJson(mAddressListArray.get(aPosition)));
        mOnLocationChangeListener.onLocationUpdate();
        dismiss();
    }
}
